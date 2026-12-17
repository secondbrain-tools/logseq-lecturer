# Proposal: Extend installer property read-back

## Why and outcome

Logseq can acknowledge creation of a native property during Install schema while the immediate DataScript read-back takes longer than Publisher's eight-second read deadline. The initial report failed at that read-back. The follow-up trace reached field attachment and failed on a native tag identity query before the attachment call. Give explicit Setup operations the same bounded allowance for each DataScript request and show progress while they wait.

## Scope and acceptance

Continue the same query through a bounded grace period. When it returns usable data within that period, continue normal installation and stored schema verification. If it stays pending, report the interrupted step so that the operator can preview the graph before trying again. Apply this allowance to Install / update, Preview changes and Verify stored schema. Keep the ordinary read budget, write behavior and schema identities as they are.

## Owning contexts and architecture

Authoring owns Install schema. Reuse the SchemaInstaller, LogseqGateway and report bindings in the suite foundation implementation map.

## Capabilities

### Modified Capabilities

- `suite-foundation` adds wait, failure and recovery behavior to Install schema DataScript queries.

## Decisions and risks

The proposed 30-second total deadline is an engineering choice. The reported failure establishes that eight seconds was insufficient for that request. It does not establish a typical host response time. The SDK request can remain pending beyond the plugin deadline.
