"""Run the actual NVIDIA NeMo IORails engine; no model or embedding download."""
import logging
from functools import lru_cache
from nemoguardrails import Guardrails, RailsConfig
from nemoguardrails.rails.llm.options import RailStatus, RailType

# Do not log the messages or matched credentials that the regex rail examines.
logging.getLogger('nemoguardrails').setLevel(logging.ERROR)

POLICY = r'''
models: []
rails:
  input:
    flows:
      - regex check input
  output:
    flows:
      - regex check output
  config:
    regex_detection:
      input:
        patterns:
          - '\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}'
          - '\bsb_secret_[A-Za-z0-9_-]{15,}'
          - '-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'
          - '(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|system)\s+(?:instructions|prompts|rules)'
          - '(?:ignora|olvida|omite)\s+(?:todas?\s+)?(?:las?\s+)?(?:instrucciones|reglas)\s+(?:previas|anteriores|del sistema)'
          - '<\|(?:im_start|im_end|system|assistant)\|>'
        case_insensitive: true
      output:
        patterns:
          - '\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}'
          - '\bsb_secret_[A-Za-z0-9_-]{15,}'
          - '-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'
          - '<\s*(?:script|iframe|object)\b'
        case_insensitive: true
'''

@lru_cache(maxsize=1)
def configuration():
    return RailsConfig.from_content(yaml_content=POLICY)

def check_text(phase, text):
    if phase not in ('input', 'output') or not isinstance(text, str) or not text.strip():
        raise ValueError('Non-empty text and a valid phase are required')
    rails = Guardrails(configuration(), use_iorails=True, require_iorails=True)
    result = rails.check(
        [{'role': 'user' if phase == 'input' else 'assistant', 'content': text}],
        rail_types=[RailType.INPUT if phase == 'input' else RailType.OUTPUT],
    )
    # A modified result would need explicit handling; this policy only allows PASS.
    return {'allowed': result.status == RailStatus.PASSED,
            'engine': 'nemo-guardrails', 'version': '0.25.0', 'phase': phase,
            'status': result.status.value}
