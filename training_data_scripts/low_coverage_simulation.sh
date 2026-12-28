#!/usr/bin/env bash
# =============================================================================
# Stage 3a: Low-coverage paired-end read simulation (NGSNGS v0.9.2.2)
#
# Purpose:
#   Simulate 3 DNA degradation conditions x 4 coverage levels = 12 low-coverage
#   (LC) read datasets per descendant individual:
#     modern      : fragment length -l 150, no damage model
#     degraded_A  : fragment length -ld norm,80,20, damage -m Illumina,0.01,0.52,0.42,0.0097
#     degraded_B  : fragment length -ld norm,40,10, damage -m Illumina,0.024,0.36,0.68,0.0097
#   Coverage levels: 0.1, 0.5, 1, 2 (x). Random seed: 42.
#
# Inputs:
#   OUTPUT_DIR/pedigree/sim_sample_descendants.vcf.gz  simulated genotypes
#   OUTPUT_DIR/pedigree/samples_fam1-5.txt             individual sample IDs
#   INPUT_DIR/Homo_sapiens.GRCh37.dna.primary_assembly.fa  GRCh37 reference FASTA
#   INPUT_DIR/AccFreqL150R1.txt and AccFreqL150R2.txt  base quality profiles
#
# Outputs:
#   OUTPUT_DIR/low_coverage_reads/<sample>_<condition>_<cov>_R1.fq.gz (and _R2)
#
# Optional environment overrides:
#   INPUT_DIR, OUTPUT_DIR, THREADS (default 17), COMPRESSION_THREADS (default 8)
# =============================================================================
set -euo pipefail

INPUT_DIR="${INPUT_DIR:-./input}"
OUTPUT_DIR="${OUTPUT_DIR:-./output}"
OUTDIR="$OUTPUT_DIR/low_coverage_reads"

NGSNGS="${NGSNGS:-ngsngs}"
VCF="$OUTPUT_DIR/pedigree/sim_sample_descendants.vcf.gz"
REFERENCE="$INPUT_DIR/Homo_sapiens.GRCh37.dna.primary_assembly.fa"
SAMPLES="$OUTPUT_DIR/pedigree/samples_fam1-5.txt"
QUALITY_DIR="$INPUT_DIR"
THREADS="${THREADS:-17}"
COMPRESSION_THREADS="${COMPRESSION_THREADS:-8}"

ADAPTER1="AGATCGGAAGAGCACACGTCTGAACTCCAGTCACCGATTCGATCTCGTATGCCGTCTTCTGCTTG"
ADAPTER2="AGATCGGAAGAGCGTCGTGTAGGGAAAGAGTGTAGATCTCGGTGGTCGCCGTATCATTT"
mkdir -p "$OUTDIR"

while IFS= read -r sample; do
    [[ -z "$sample" ]] && continue
    for condition in modern degraded_A degraded_B; do
        length_args=(-l 150)
        damage_args=()
        if [[ "$condition" == "degraded_A" ]]; then
            length_args=(-ld norm,80,20)
            damage_args=(-m Illumina,0.01,0.52,0.42,0.0097)
        elif [[ "$condition" == "degraded_B" ]]; then
            length_args=(-ld norm,40,10)
            damage_args=(-m Illumina,0.024,0.36,0.68,0.0097)
        fi

        for coverage in 0.1 0.5 1 2; do
            prefix="$OUTDIR/${sample}_${condition}_${coverage}"
            # Skip pairs already generated.
            [[ -f "${prefix}_R1.fq.gz" && -f "${prefix}_R2.fq.gz" ]] && continue

            "$NGSNGS" \
                -i "$REFERENCE" -c "$coverage" \
                "${length_args[@]}" "${damage_args[@]}" \
                -seq PE -f fq.gz \
                -vcf "$VCF" --headername "$sample" \
                -s 42 -a1 "$ADAPTER1" -a2 "$ADAPTER2" \
                -q1 "$QUALITY_DIR/AccFreqL150R1.txt" \
                -q2 "$QUALITY_DIR/AccFreqL150R2.txt" \
                -t "$THREADS" -t2 "$COMPRESSION_THREADS" \
                -o "$prefix"
        done
    done
done < "$SAMPLES"
