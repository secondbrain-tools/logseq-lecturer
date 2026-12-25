"""Requested/enabled target lifecycle with complete retained dependency closures."""
from dataclasses import dataclass
from collections.abc import Mapping
from pathlib import Path
from app.logseq.native import NativeDataError,plain
from app.authoring.serialization import model_data
from .publisher import TARGETS,canonical,sha,relative


def target_fingerprint(plan,*,composition_fingerprint,resources,compiler=None,metadata=None,renderer_sha256,rendered_source=None):
    """Hash effective target semantics, excluding raw/inactive fields and policy.

    Snapshot IDs, unrequested-target styles, resolution provenance, and the time
    of the job are not rendered content. A generation date's displayed date is.
    """
    def node(value):
        return {'uuid':value.source.source_uuid,'kind':value.source.kind,
            'occurrence':value.occurrence.anchor,'parts':model_data(value.source.parts),
            'settings':{k:model_data(v) for k,v in value.settings.items()
                        if not k.startswith('__') and k!='publication.outputs' and not k.startswith('composition.')},
            'children':[node(c) for c in value.children],'notes':[node(c) for c in value.notes]}
    displayed_metadata={k:plain(v) for k,v in (metadata or {}).items() if k not in ('exportTimestamp','timezone')}
    if rendered_source is not None:
        if not isinstance(rendered_source,bytes):raise TypeError('RENDERED_SOURCE_BYTES_REQUIRED')
        return sha(canonical({'identity':plan.publication.identity.key,'target':plan.target.value,'composition':composition_fingerprint,'resources':plain(resources),'compiler':plain(compiler),'rendererSha256':renderer_sha256,'renderedSourceSha256':sha(rendered_source)}))
    data={'identity':plan.publication.identity.key,'target':plan.target.value,
          'nodes':[node(n) for n in plan.roots],'generated':model_data(plan.generated),
          'composition':composition_fingerprint,'resources':plain(resources),'compiler':plain(compiler),
          'metadata':displayed_metadata,'rendererSha256':renderer_sha256}
    return sha(canonical(data))


@dataclass(frozen=True)
class LifecycleDecision:
    render: tuple[str,...]
    carry: tuple[str,...]
    disabled: tuple[str,...]
    missing: tuple[str,...]
    no_op: bool


def decide(job,current,desired,*,display_title):
    if set(desired)!=set(TARGETS):raise NativeDataError('DESIRED_TARGET_FINGERPRINTS_REQUIRED')
    enabled=set(job.data['enabledTargets']);requested=set(job.data['requestedTargets'])
    render=tuple(t for t in TARGETS if t in enabled & requested)
    carry=tuple(t for t in TARGETS if t in enabled-requested and current is not None and current.manifest['targets'][t]['status'] in ('fresh','stale'))
    disabled=tuple(t for t in TARGETS if t not in enabled)
    missing=tuple(t for t in TARGETS if t in enabled-requested and t not in carry)
    no_op=current is not None and not render and set(current.manifest['policy']['enabledTargets'])==enabled and current.manifest['displayTitle']==display_title
    if no_op:
        for target in TARGETS:
            prior=current.manifest['targets'][target]
            expected='disabled' if target in disabled else 'not-generated' if target in missing else 'fresh' if prior['inputFingerprint']==desired[target] else 'stale'
            if prior['status']!=expected:no_op=False
        # A changed desired fingerprint for a missing/disabled output is still
        # new validated metadata and should not be silently discarded.
        if dict(current.manifest['desiredTargetFingerprints'])!=dict(desired):no_op=False
    return LifecycleDecision(render,carry,disabled,missing,no_op)


class OutputLifecycle:
    def __init__(self, publisher, *, publication=None):
        self.publisher = publisher
        self.stage = publication.stage if publication is not None else publisher.stage
        self.reconcile = publication.reconcile if publication is not None else publisher.reconcile_build
        self.direct = publication is not None
        self.check_retained = publication.check_retained if self.direct else None

    def publish(self,job,*,desired_fingerprints,display_title,renderers,created_at=None,before_commit=None):
        p = self.publisher
        current = p.published(job.identity, verify_files=False)
        current_direct = current is not None and current.build is not None and current.build.generation_id is None
        decision=decide(job,current,desired_fingerprints,display_title=display_title)
        with p.lock(job.identity) as root:
            if self.check_retained is not None:
                retained = self.check_retained(job, root, current, decision.carry)
            else:
                p.check_job(job, root)
                retained = {target: p.retained_source(job.identity, current, target) for target in decision.carry}
            if decision.no_op and current_direct == self.direct and not any(item[2] for item in retained.values()):
                if before_commit is not None:
                    before_commit()
                try:
                    return self.reconcile(current, placement=job.placement)
                finally:
                    p.set_state(job,'no-op')
        with self.stage(job) as stage:
            targets={}
            for target in decision.render:
                renderer=renderers.get(target)
                if renderer is None:raise NativeDataError('TARGET_RENDERER_REQUIRED',target)
                targets[target]=renderer(stage,target)
            for target in decision.carry:
                directory, record, _ = retained[target]
                # Only top-level fields change here. Stage.manifest detaches
                # nested inputs and dependencies once for the complete candidate.
                prior = dict(record)
                dependencies = []
                for dependency in prior['dependencies']:
                    path = relative(dependency['path'])
                    source = directory / path
                    if dependency['storage']=='immutable-cache-link':
                        copied=stage.link(dependency['path'],Path(source.readlink()))
                    else:
                        try:
                            copied = stage.copy_retained(dependency, source)
                        except (OSError, NativeDataError) as error:
                            raise NativeDataError('RETAINED_TARGET_UNAVAILABLE', target) from error
                    dependencies.append(copied)
                prior.update(provenance='carried-forward',dependencies=dependencies,
                    status='fresh' if prior['inputFingerprint']==desired_fingerprints[target] else 'stale')
                stage.record_carried_provenance(target, prior, from_direct=current_direct)
                targets[target]=prior
            for target in decision.disabled:targets[target]={'status':'disabled','provenance':'none'}
            for target in decision.missing:targets[target]={'status':'not-generated','provenance':'none'}
            manifest=stage.manifest(display_title=display_title,desired_fingerprints=desired_fingerprints,
                                    targets=targets,created_at=created_at)
            return stage.commit(manifest, before_commit=before_commit)
