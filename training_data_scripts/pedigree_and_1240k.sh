#!/usr/bin/env bash
# =============================================================================
# Stage 1: Pedigree simulation and original 1240K dataset (ori-1240k)
# Tool: ped-sim (v1.4.5) + bcftools
#
# Purpose:
#   Simulate five-generation pedigrees from a 1000G Han Chinese founder pool
#   (CHB + CHS, 208 individuals), select descendants in generations 2-5, and
#   extract biallelic SNPs on the 1240K panel.
#
# Inputs (under INPUT_DIR, default ./input):
#   family_sim.def                  ped-sim pedigree definition file
#   refined_mf.simmap               sex-specific recombination map (cM / bp)
#   nu_p_campbell.tsv               crossover interference model parameters
#   merged_CHB_CHS.vcf.gz (+ .tbi)  founder genotypes (CHB and CHS)
#   CHB_CHS_sample_sex.txt          sex labels for founder samples
#   1240K_positions.txt             target 1240K panel positions
#
# Outputs (under OUTPUT_DIR/pedigree, default ./output/pedigree):
#   sim_sample.vcf.gz               all simulated individuals
#   sim_sample_descendants.vcf.gz   descendants in generations 2-5 only
#   ori-1240k.vcf.gz                descendants subset to 1240K panel sites
#   samples_fam1-5.txt              descendant sample ID list
#
# Optional environment overrides:
#   INPUT_DIR, OUTPUT_DIR, SEED (default 42)
# =============================================================================
set -euo pipefail

INPUT_DIR="${INPUT_DIR:-./input}"
OUTPUT_DIR="${OUTPUT_DIR:-./output}"
OUTDIR="$OUTPUT_DIR/pedigree"
SEED="${SEED:-42}"

DEF="$INPUT_DIR/family_sim.def"
MAP="$INPUT_DIR/refined_mf.simmap"
INTF="$INPUT_DIR/nu_p_campbell.tsv"
FOUNDER_VCF="$INPUT_DIR/merged_CHB_CHS.vcf.gz"
SEXES="$INPUT_DIR/CHB_CHS_sample_sex.txt"
POSITIONS="$INPUT_DIR/1240K_positions.txt"

SIM_PREFIX="$OUTDIR/sim_sample"
SIM_VCF="$SIM_PREFIX.vcf.gz"
DESC_LIST="$OUTDIR/samples_fam1-5.txt"
DESC_VCF="$OUTDIR/sim_sample_descendants.vcf.gz"
ORI_VCF="$OUTDIR/ori-1240k.vcf.gz"

mkdir -p "$OUTDIR"

# 1. Simulate pedigrees (skips re-running if output VCF already exists).
if [[ ! -f "$SIM_VCF" ]]; then
    ped-sim \
        -d "$DEF" -m "$MAP" -i "$FOUNDER_VCF" -o "$SIM_PREFIX" \
        --intf "$INTF" --sexes "$SEXES" \
        --err_rate 0 --miss_rate 0 --seed "$SEED" --keep_phase
fi

# 2. Select descendant individuals from generations 2 to 5 (g2-g5).
bcftools query -l "$SIM_VCF" | \
    awk '/^fam[0-9]+_g[2-5]-b[0-9]+-i[0-9]+$/' > "$DESC_LIST"

# 3. Extract descendants with biallelic SNPs (all available simulated sites).
if [[ ! -f "$DESC_VCF" ]]; then
    bcftools view -S "$DESC_LIST" -m2 -M2 -v snps -Oz -o "$DESC_VCF" "$SIM_VCF"
fi

# 4. Subset descendants to the 1240K panel positions (ori-1240k).
if [[ ! -f "$ORI_VCF" ]]; then
    bcftools view -S "$DESC_LIST" -R "$POSITIONS" -m2 -M2 -v snps \
        -Oz -o "$ORI_VCF" "$SIM_VCF"
fi

bcftools index -f "$SIM_VCF"
bcftools index -f "$DESC_VCF"
bcftools index -f "$ORI_VCF"

printf 'Descendants: %s\n' "$(wc -l < "$DESC_LIST")"
printf 'ori-1240k sites: %s\n' "$(bcftools view -H "$ORI_VCF" | wc -l)"
