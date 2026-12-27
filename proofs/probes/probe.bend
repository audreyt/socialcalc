import Base
import ../../core/spill-pivot/kernel.bend as K

# Only this observer has a scalar ABI. The shipping API stays unchanged.
def code(result: K.MutationDecision) -> Nat:
  match result:
    case K.MutAllow{}:
      0n
    case K.MutSpillErr{}:
      1n
    case K.MutPivotErr{}:
      2n

def blockers(s1: Bool, p1: Bool, s2: Bool, p2: Bool) -> Nat:
  code(K.scan_mutation_decision([
    K.MutationFlag{s1, p1, False{}, False{}},
    K.MutationFlag{s2, p2, False{}, False{}}
  ], False{}))
