import Base
import ../../core/spill-pivot/kernel.bend as K

# Closed inputs from the PrepareSpillMutation test, not a replacement for
# the universal scan laws in core/spill-pivot/LAWS.bend.
# Keep list literals on one line for b2r 0.5.0's strict core reader.
law pivot_before_spill:
  {K.scan_mutation_decision([K.MutationFlag{False{}, True{}, False{}, False{}}, K.MutationFlag{True{}, False{}, False{}, False{}}], False{}) == K.MutPivotErr{} : K.MutationDecision}

law spill_before_pivot:
  {K.scan_mutation_decision([K.MutationFlag{True{}, False{}, False{}, False{}}, K.MutationFlag{False{}, True{}, False{}, False{}}], False{}) == K.MutSpillErr{} : K.MutationDecision}
