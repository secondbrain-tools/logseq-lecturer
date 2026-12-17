"""Complete generated-content planning after visibility and effective settings."""
from .citations import scoped_registry
from .figures import register_figures
from .contents import plan_contents

def prepare_generated(plan,*,workspace=None,custom_csl=None):
    return scoped_registry(plan_contents(register_figures(plan)),workspace=workspace,custom_csl=custom_csl)
