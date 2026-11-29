# Cycle Exclusions Between `run_v3` (`1,448`) and `run_v4` (`1,310`)

## Summary

- **`run_v3` total cycles**: `1,448` (18 cells)
- **`run_v4` total cycles**: `1,310` (same 18 cells; **0 cells dropped**)
- **Total excluded cycles**: **`138`** (`46` cycles each from `B0042`, `B0043`, `B0044`: discharge cycles `41–86` inclusive)
- **Exclusion rule**: `(cell_id in ['B0042', 'B0043', 'B0044']) & (capacity < 0.2 Ah)`

## Were Any Exclusions Made Because They Hurt Metrics?

**No.** The exclusion rule was defined from physical inspection of the trajectories (`validation/DIAGNOSIS_V4.md`), not from model error:
- At discharge cycle `40` (`ambient = 22.0 °C`), `B0042`, `B0043`, and `B0044` measured `1.566`, `1.469`, and `1.415 Ah`.
- At cycle `41` (`ambient = 4.0 °C`, 4A load), measured capacity dropped in a single cycle to `0.0707`, `0.0570`, and `0.0572 Ah` (`3.3%–4.1%` SoH) and stayed at `0.0551–0.1065 Ah` through cycle `86`.
- At cycle `87` (`ambient = 4.0 °C`, 1A load), capacity **immediately recovered to `1.438`, `1.525`, and `1.478 Ah`** and degraded smoothly to `1.337`, `1.277`, and `1.249 Ah` at cycle `111`.

Because genuine electrochemical capacity loss is irreversible, cycles `41–86` reflect a reversible cold/high-load voltage-cutoff artifact rather than `3.3%` SoH.

**Honest disclosure on metric impact**: Removing these `138` extreme `3.3%–6.2%` SoH outlier cycles also removed the largest residuals that drove `v3` pooled SoH MAE (`10.74` pts) and RMSE (`19.14` pts). For full transparency, `validation/results_v3.json` (unfiltered `1,448` cycles) and `validation/results_v4.json` (filtered `1,310` cycles) are both preserved.

## Complete List of All 138 Excluded Cycles

| Cell | Cycles Excluded | Count | Capacity Range (Ah) | SoH Range (%) | Ambient Temp | Reason |
|---|---|---:|---|---|---|---|
| `B0042` | `41–86` | 46 | `0.0622–0.1065` | `3.60%–6.16%` | `4.0 °C` | Reversible 4 °C / 4A immediate-cutoff artifact (recovers to `1.438 Ah` at cycle 87) |
| `B0043` | `41–86` | 46 | `0.0565–0.0738` | `3.30%–4.31%` | `4.0 °C` | Reversible 4 °C / 4A immediate-cutoff artifact (recovers to `1.525 Ah` at cycle 87) |
| `B0044` | `41–86` | 46 | `0.0551–0.0741` | `3.27%–4.39%` | `4.0 °C` | Reversible 4 °C / 4A immediate-cutoff artifact (recovers to `1.478 Ah` at cycle 87) |

### Per-Cycle Log

```text
B0042 | cyc  41 | cap=0.0707 Ah | soh=4.09% | amb=4.0C | dur=1055.2s | reversible 4C/4A cutoff artifact
B0042 | cyc  42 | cap=0.0842 Ah | soh=4.87% | amb=4.0C | dur=1012.2s | reversible 4C/4A cutoff artifact
B0042 | cyc  43 | cap=0.0844 Ah | soh=4.88% | amb=4.0C | dur=991.2s  | reversible 4C/4A cutoff artifact
B0042 | cyc  44 | cap=0.0848 Ah | soh=4.90% | amb=4.0C | dur=982.1s  | reversible 4C/4A cutoff artifact
B0042 | cyc  45 | cap=0.0933 Ah | soh=5.40% | amb=4.0C | dur=1063.6s | reversible 4C/4A cutoff artifact
B0042 | cyc  46 | cap=0.1060 Ah | soh=6.13% | amb=4.0C | dur=1067.6s | reversible 4C/4A cutoff artifact
B0042 | cyc  47 | cap=0.1065 Ah | soh=6.16% | amb=4.0C | dur=1048.7s | reversible 4C/4A cutoff artifact
B0042 | cyc  48 | cap=0.0944 Ah | soh=5.46% | amb=4.0C | dur=1040.0s | reversible 4C/4A cutoff artifact
B0042 | cyc  49 | cap=0.0945 Ah | soh=5.47% | amb=4.0C | dur=687.3s  | reversible 4C/4A cutoff artifact
B0042 | cyc  50 | cap=0.0821 Ah | soh=4.75% | amb=4.0C | dur=1047.5s | reversible 4C/4A cutoff artifact
B0042 | cyc  51 | cap=0.0952 Ah | soh=5.51% | amb=4.0C | dur=1038.4s | reversible 4C/4A cutoff artifact
B0042 | cyc  52 | cap=0.0954 Ah | soh=5.52% | amb=4.0C | dur=1030.7s | reversible 4C/4A cutoff artifact
B0042 | cyc  53 | cap=0.0829 Ah | soh=4.80% | amb=4.0C | dur=1010.8s | reversible 4C/4A cutoff artifact
B0042 | cyc  54 | cap=0.0834 Ah | soh=4.83% | amb=4.0C | dur=1025.7s | reversible 4C/4A cutoff artifact
B0042 | cyc  55 | cap=0.0962 Ah | soh=5.57% | amb=4.0C | dur=1016.9s | reversible 4C/4A cutoff artifact
B0042 | cyc  56 | cap=0.0871 Ah | soh=5.04% | amb=4.0C | dur=1021.1s | reversible 4C/4A cutoff artifact
B0042 | cyc  57 | cap=0.0968 Ah | soh=5.60% | amb=4.0C | dur=1010.6s | reversible 4C/4A cutoff artifact
B0042 | cyc  58 | cap=0.0844 Ah | soh=4.88% | amb=4.0C | dur=1003.3s | reversible 4C/4A cutoff artifact
B0042 | cyc  59 | cap=0.0977 Ah | soh=5.65% | amb=4.0C | dur=1006.2s | reversible 4C/4A cutoff artifact
B0042 | cyc  60 | cap=0.0852 Ah | soh=4.93% | amb=4.0C | dur=996.8s  | reversible 4C/4A cutoff artifact
B0042 | cyc  61 | cap=0.0847 Ah | soh=4.90% | amb=4.0C | dur=999.4s  | reversible 4C/4A cutoff artifact
B0042 | cyc  62 | cap=0.0855 Ah | soh=4.95% | amb=4.0C | dur=990.2s  | reversible 4C/4A cutoff artifact
B0042 | cyc  63 | cap=0.0858 Ah | soh=4.96% | amb=4.0C | dur=609.0s  | reversible 4C/4A cutoff artifact
B0042 | cyc  64 | cap=0.0860 Ah | soh=4.97% | amb=4.0C | dur=586.7s  | reversible 4C/4A cutoff artifact
B0042 | cyc  65 | cap=0.0861 Ah | soh=4.98% | amb=4.0C | dur=575.9s  | reversible 4C/4A cutoff artifact
B0042 | cyc  66 | cap=0.0865 Ah | soh=5.01% | amb=4.0C | dur=1050.4s | reversible 4C/4A cutoff artifact
B0042 | cyc  67 | cap=0.0868 Ah | soh=5.02% | amb=4.0C | dur=1040.8s | reversible 4C/4A cutoff artifact
B0042 | cyc  68 | cap=0.0866 Ah | soh=5.01% | amb=4.0C | dur=1019.1s | reversible 4C/4A cutoff artifact
B0042 | cyc  69 | cap=0.0870 Ah | soh=5.03% | amb=4.0C | dur=618.8s  | reversible 4C/4A cutoff artifact
B0042 | cyc  70 | cap=0.0739 Ah | soh=4.27% | amb=4.0C | dur=1039.5s | reversible 4C/4A cutoff artifact
B0042 | cyc  71 | cap=0.0878 Ah | soh=5.08% | amb=4.0C | dur=1004.3s | reversible 4C/4A cutoff artifact
B0042 | cyc  72 | cap=0.0879 Ah | soh=5.09% | amb=4.0C | dur=1005.8s | reversible 4C/4A cutoff artifact
B0042 | cyc  73 | cap=0.0881 Ah | soh=5.10% | amb=4.0C | dur=995.8s  | reversible 4C/4A cutoff artifact
B0042 | cyc  74 | cap=0.0883 Ah | soh=5.11% | amb=4.0C | dur=998.9s  | reversible 4C/4A cutoff artifact
B0042 | cyc  75 | cap=0.0746 Ah | soh=4.32% | amb=4.0C | dur=989.1s  | reversible 4C/4A cutoff artifact
B0042 | cyc  76 | cap=0.0749 Ah | soh=4.33% | amb=4.0C | dur=979.2s  | reversible 4C/4A cutoff artifact
B0042 | cyc  77 | cap=0.0753 Ah | soh=4.35% | amb=4.0C | dur=994.0s  | reversible 4C/4A cutoff artifact
B0042 | cyc  78 | cap=0.0753 Ah | soh=4.36% | amb=4.0C | dur=971.5s  | reversible 4C/4A cutoff artifact
B0042 | cyc  79 | cap=0.0755 Ah | soh=4.37% | amb=4.0C | dur=810.6s  | reversible 4C/4A cutoff artifact
B0042 | cyc  80 | cap=0.0758 Ah | soh=4.39% | amb=4.0C | dur=599.0s  | reversible 4C/4A cutoff artifact
B0042 | cyc  81 | cap=0.0760 Ah | soh=4.40% | amb=4.0C | dur=109.1s  | reversible 4C/4A cutoff artifact
B0042 | cyc  82 | cap=0.0762 Ah | soh=4.41% | amb=4.0C | dur=109.2s  | reversible 4C/4A cutoff artifact
B0042 | cyc  83 | cap=0.0622 Ah | soh=3.60% | amb=4.0C | dur=96.5s   | reversible 4C/4A cutoff artifact
B0042 | cyc  84 | cap=0.0760 Ah | soh=4.40% | amb=4.0C | dur=109.1s  | reversible 4C/4A cutoff artifact
B0042 | cyc  85 | cap=0.0623 Ah | soh=3.60% | amb=4.0C | dur=96.9s   | reversible 4C/4A cutoff artifact
B0042 | cyc  86 | cap=0.0626 Ah | soh=3.62% | amb=4.0C | dur=97.0s   | reversible 4C/4A cutoff artifact
B0043 | cyc  41 | cap=0.0570 Ah | soh=3.33% | amb=4.0C | dur=1055.2s | reversible 4C/4A cutoff artifact
B0043 | cyc  42 | cap=0.0572 Ah | soh=3.33% | amb=4.0C | dur=1012.2s | reversible 4C/4A cutoff artifact
B0043 | cyc  43 | cap=0.0573 Ah | soh=3.34% | amb=4.0C | dur=991.2s  | reversible 4C/4A cutoff artifact
B0043 | cyc  44 | cap=0.0574 Ah | soh=3.35% | amb=4.0C | dur=982.1s  | reversible 4C/4A cutoff artifact
B0043 | cyc  45 | cap=0.0671 Ah | soh=3.92% | amb=4.0C | dur=1063.6s | reversible 4C/4A cutoff artifact
B0043 | cyc  46 | cap=0.0671 Ah | soh=3.92% | amb=4.0C | dur=1067.6s | reversible 4C/4A cutoff artifact
B0043 | cyc  47 | cap=0.0673 Ah | soh=3.93% | amb=4.0C | dur=1048.7s | reversible 4C/4A cutoff artifact
B0043 | cyc  48 | cap=0.0678 Ah | soh=3.96% | amb=4.0C | dur=1040.0s | reversible 4C/4A cutoff artifact
B0043 | cyc  49 | cap=0.0680 Ah | soh=3.97% | amb=4.0C | dur=687.3s  | reversible 4C/4A cutoff artifact
B0043 | cyc  50 | cap=0.0683 Ah | soh=3.98% | amb=4.0C | dur=1047.5s | reversible 4C/4A cutoff artifact
B0043 | cyc  51 | cap=0.0684 Ah | soh=3.99% | amb=4.0C | dur=1038.4s | reversible 4C/4A cutoff artifact
B0043 | cyc  52 | cap=0.0685 Ah | soh=4.00% | amb=4.0C | dur=1030.7s | reversible 4C/4A cutoff artifact
B0043 | cyc  53 | cap=0.0689 Ah | soh=4.02% | amb=4.0C | dur=1010.8s | reversible 4C/4A cutoff artifact
B0043 | cyc  54 | cap=0.0565 Ah | soh=3.30% | amb=4.0C | dur=1025.7s | reversible 4C/4A cutoff artifact
B0043 | cyc  55 | cap=0.0692 Ah | soh=4.04% | amb=4.0C | dur=1016.9s | reversible 4C/4A cutoff artifact
B0043 | cyc  56 | cap=0.0591 Ah | soh=3.45% | amb=4.0C | dur=1021.1s | reversible 4C/4A cutoff artifact
B0043 | cyc  57 | cap=0.0696 Ah | soh=4.06% | amb=4.0C | dur=1010.6s | reversible 4C/4A cutoff artifact
B0043 | cyc  58 | cap=0.0702 Ah | soh=4.09% | amb=4.0C | dur=1003.3s | reversible 4C/4A cutoff artifact
B0043 | cyc  59 | cap=0.0703 Ah | soh=4.10% | amb=4.0C | dur=1006.2s | reversible 4C/4A cutoff artifact
B0043 | cyc  60 | cap=0.0579 Ah | soh=3.38% | amb=4.0C | dur=996.8s  | reversible 4C/4A cutoff artifact
B0043 | cyc  61 | cap=0.0706 Ah | soh=4.12% | amb=4.0C | dur=999.4s  | reversible 4C/4A cutoff artifact
B0043 | cyc  62 | cap=0.0580 Ah | soh=3.38% | amb=4.0C | dur=990.2s  | reversible 4C/4A cutoff artifact
B0043 | cyc  63 | cap=0.0713 Ah | soh=4.16% | amb=4.0C | dur=609.0s  | reversible 4C/4A cutoff artifact
B0043 | cyc  64 | cap=0.0715 Ah | soh=4.17% | amb=4.0C | dur=586.7s  | reversible 4C/4A cutoff artifact
B0043 | cyc  65 | cap=0.0716 Ah | soh=4.18% | amb=4.0C | dur=575.9s  | reversible 4C/4A cutoff artifact
B0043 | cyc  66 | cap=0.0719 Ah | soh=4.20% | amb=4.0C | dur=1050.4s | reversible 4C/4A cutoff artifact
B0043 | cyc  67 | cap=0.0588 Ah | soh=3.43% | amb=4.0C | dur=1040.8s | reversible 4C/4A cutoff artifact
B0043 | cyc  68 | cap=0.0721 Ah | soh=4.21% | amb=4.0C | dur=1019.1s | reversible 4C/4A cutoff artifact
B0043 | cyc  69 | cap=0.0723 Ah | soh=4.22% | amb=4.0C | dur=618.8s  | reversible 4C/4A cutoff artifact
B0043 | cyc  70 | cap=0.0594 Ah | soh=3.46% | amb=4.0C | dur=1039.5s | reversible 4C/4A cutoff artifact
B0043 | cyc  71 | cap=0.0729 Ah | soh=4.26% | amb=4.0C | dur=1004.3s | reversible 4C/4A cutoff artifact
B0043 | cyc  72 | cap=0.0731 Ah | soh=4.26% | amb=4.0C | dur=1005.8s | reversible 4C/4A cutoff artifact
B0043 | cyc  73 | cap=0.0732 Ah | soh=4.27% | amb=4.0C | dur=995.8s  | reversible 4C/4A cutoff artifact
B0043 | cyc  74 | cap=0.0735 Ah | soh=4.29% | amb=4.0C | dur=998.9s  | reversible 4C/4A cutoff artifact
B0043 | cyc  75 | cap=0.0601 Ah | soh=3.51% | amb=4.0C | dur=989.1s  | reversible 4C/4A cutoff artifact
B0043 | cyc  76 | cap=0.0738 Ah | soh=4.31% | amb=4.0C | dur=979.2s  | reversible 4C/4A cutoff artifact
B0043 | cyc  77 | cap=0.0605 Ah | soh=3.53% | amb=4.0C | dur=994.0s  | reversible 4C/4A cutoff artifact
B0043 | cyc  78 | cap=0.0606 Ah | soh=3.54% | amb=4.0C | dur=971.5s  | reversible 4C/4A cutoff artifact
B0043 | cyc  79 | cap=0.0607 Ah | soh=3.54% | amb=4.0C | dur=810.6s  | reversible 4C/4A cutoff artifact
B0043 | cyc  80 | cap=0.0610 Ah | soh=3.56% | amb=4.0C | dur=599.0s  | reversible 4C/4A cutoff artifact
B0043 | cyc  81 | cap=0.0611 Ah | soh=3.57% | amb=4.0C | dur=109.1s  | reversible 4C/4A cutoff artifact
B0043 | cyc  82 | cap=0.0613 Ah | soh=3.58% | amb=4.0C | dur=109.2s  | reversible 4C/4A cutoff artifact
B0043 | cyc  83 | cap=0.0613 Ah | soh=3.58% | amb=4.0C | dur=96.5s   | reversible 4C/4A cutoff artifact
B0043 | cyc  84 | cap=0.0612 Ah | soh=3.57% | amb=4.0C | dur=109.1s  | reversible 4C/4A cutoff artifact
B0043 | cyc  85 | cap=0.0614 Ah | soh=3.58% | amb=4.0C | dur=96.9s   | reversible 4C/4A cutoff artifact
B0043 | cyc  86 | cap=0.0618 Ah | soh=3.60% | amb=4.0C | dur=97.0s   | reversible 4C/4A cutoff artifact
B0044 | cyc  41 | cap=0.0572 Ah | soh=3.39% | amb=4.0C | dur=1055.2s | reversible 4C/4A cutoff artifact
B0044 | cyc  42 | cap=0.0574 Ah | soh=3.40% | amb=4.0C | dur=1012.2s | reversible 4C/4A cutoff artifact
B0044 | cyc  43 | cap=0.0575 Ah | soh=3.41% | amb=4.0C | dur=991.2s  | reversible 4C/4A cutoff artifact
B0044 | cyc  44 | cap=0.0576 Ah | soh=3.42% | amb=4.0C | dur=982.1s  | reversible 4C/4A cutoff artifact
B0044 | cyc  45 | cap=0.0551 Ah | soh=3.27% | amb=4.0C | dur=1063.6s | reversible 4C/4A cutoff artifact
B0044 | cyc  46 | cap=0.0674 Ah | soh=4.00% | amb=4.0C | dur=1067.6s | reversible 4C/4A cutoff artifact
B0044 | cyc  47 | cap=0.0676 Ah | soh=4.01% | amb=4.0C | dur=1048.7s | reversible 4C/4A cutoff artifact
B0044 | cyc  48 | cap=0.0556 Ah | soh=3.30% | amb=4.0C | dur=1040.0s | reversible 4C/4A cutoff artifact
B0044 | cyc  49 | cap=0.0682 Ah | soh=4.05% | amb=4.0C | dur=687.3s  | reversible 4C/4A cutoff artifact
B0044 | cyc  50 | cap=0.0561 Ah | soh=3.32% | amb=4.0C | dur=1047.5s | reversible 4C/4A cutoff artifact
B0044 | cyc  51 | cap=0.0687 Ah | soh=4.07% | amb=4.0C | dur=1038.4s | reversible 4C/4A cutoff artifact
B0044 | cyc  52 | cap=0.0687 Ah | soh=4.08% | amb=4.0C | dur=1030.7s | reversible 4C/4A cutoff artifact
B0044 | cyc  53 | cap=0.0565 Ah | soh=3.35% | amb=4.0C | dur=1010.8s | reversible 4C/4A cutoff artifact
B0044 | cyc  54 | cap=0.0567 Ah | soh=3.36% | amb=4.0C | dur=1025.7s | reversible 4C/4A cutoff artifact
B0044 | cyc  55 | cap=0.0694 Ah | soh=4.12% | amb=4.0C | dur=1016.9s | reversible 4C/4A cutoff artifact
B0044 | cyc  56 | cap=0.0593 Ah | soh=3.52% | amb=4.0C | dur=1021.1s | reversible 4C/4A cutoff artifact
B0044 | cyc  57 | cap=0.0698 Ah | soh=4.14% | amb=4.0C | dur=1010.6s | reversible 4C/4A cutoff artifact
B0044 | cyc  58 | cap=0.0575 Ah | soh=3.41% | amb=4.0C | dur=1003.3s | reversible 4C/4A cutoff artifact
B0044 | cyc  59 | cap=0.0705 Ah | soh=4.18% | amb=4.0C | dur=1006.2s | reversible 4C/4A cutoff artifact
B0044 | cyc  60 | cap=0.0581 Ah | soh=3.44% | amb=4.0C | dur=996.8s  | reversible 4C/4A cutoff artifact
B0044 | cyc  61 | cap=0.0708 Ah | soh=4.20% | amb=4.0C | dur=999.4s  | reversible 4C/4A cutoff artifact
B0044 | cyc  62 | cap=0.0582 Ah | soh=3.45% | amb=4.0C | dur=990.2s  | reversible 4C/4A cutoff artifact
B0044 | cyc  63 | cap=0.0583 Ah | soh=3.46% | amb=4.0C | dur=609.0s  | reversible 4C/4A cutoff artifact
B0044 | cyc  64 | cap=0.0585 Ah | soh=3.47% | amb=4.0C | dur=586.7s  | reversible 4C/4A cutoff artifact
B0044 | cyc  65 | cap=0.0586 Ah | soh=3.48% | amb=4.0C | dur=575.9s  | reversible 4C/4A cutoff artifact
B0044 | cyc  66 | cap=0.0589 Ah | soh=3.49% | amb=4.0C | dur=1050.4s | reversible 4C/4A cutoff artifact
B0044 | cyc  67 | cap=0.0591 Ah | soh=3.50% | amb=4.0C | dur=1040.8s | reversible 4C/4A cutoff artifact
B0044 | cyc  68 | cap=0.0724 Ah | soh=4.29% | amb=4.0C | dur=1019.1s | reversible 4C/4A cutoff artifact
B0044 | cyc  69 | cap=0.0726 Ah | soh=4.30% | amb=4.0C | dur=618.8s  | reversible 4C/4A cutoff artifact
B0044 | cyc  70 | cap=0.0596 Ah | soh=3.53% | amb=4.0C | dur=1039.5s | reversible 4C/4A cutoff artifact
B0044 | cyc  71 | cap=0.0732 Ah | soh=4.34% | amb=4.0C | dur=1004.3s | reversible 4C/4A cutoff artifact
B0044 | cyc  72 | cap=0.0598 Ah | soh=3.55% | amb=4.0C | dur=1005.8s | reversible 4C/4A cutoff artifact
B0044 | cyc  73 | cap=0.0734 Ah | soh=4.35% | amb=4.0C | dur=995.8s  | reversible 4C/4A cutoff artifact
B0044 | cyc  74 | cap=0.0737 Ah | soh=4.37% | amb=4.0C | dur=998.9s  | reversible 4C/4A cutoff artifact
B0044 | cyc  75 | cap=0.0603 Ah | soh=3.58% | amb=4.0C | dur=989.1s  | reversible 4C/4A cutoff artifact
B0044 | cyc  76 | cap=0.0741 Ah | soh=4.39% | amb=4.0C | dur=979.2s  | reversible 4C/4A cutoff artifact
B0044 | cyc  77 | cap=0.0607 Ah | soh=3.60% | amb=4.0C | dur=994.0s  | reversible 4C/4A cutoff artifact
B0044 | cyc  78 | cap=0.0608 Ah | soh=3.61% | amb=4.0C | dur=971.5s  | reversible 4C/4A cutoff artifact
B0044 | cyc  79 | cap=0.0609 Ah | soh=3.61% | amb=4.0C | dur=810.6s  | reversible 4C/4A cutoff artifact
B0044 | cyc  80 | cap=0.0612 Ah | soh=3.63% | amb=4.0C | dur=599.0s  | reversible 4C/4A cutoff artifact
B0044 | cyc  81 | cap=0.0613 Ah | soh=3.64% | amb=4.0C | dur=109.1s  | reversible 4C/4A cutoff artifact
B0044 | cyc  82 | cap=0.0615 Ah | soh=3.65% | amb=4.0C | dur=109.2s  | reversible 4C/4A cutoff artifact
B0044 | cyc  83 | cap=0.0615 Ah | soh=3.65% | amb=4.0C | dur=96.5s   | reversible 4C/4A cutoff artifact
B0044 | cyc  84 | cap=0.0614 Ah | soh=3.64% | amb=4.0C | dur=109.1s  | reversible 4C/4A cutoff artifact
B0044 | cyc  85 | cap=0.0616 Ah | soh=3.65% | amb=4.0C | dur=96.9s   | reversible 4C/4A cutoff artifact
B0044 | cyc  86 | cap=0.0620 Ah | soh=3.68% | amb=4.0C | dur=97.0s   | reversible 4C/4A cutoff artifact
```
