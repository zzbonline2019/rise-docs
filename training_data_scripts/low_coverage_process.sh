#!/usr/bin/env bash
# =============================================================================
# Stage 3b: Read processing and genotype likelihood calling
#
# Pipeline per FASTQ pair:
#   1. Trimmomatic (v0.39)   adapter clipping (ILLUMINACLIP:2:10:5)
#   2. BWA-MEM (v0.7.19)     align to GRCh37 with @RG header, samtools sort/index
#   3. Picard MarkDuplicates mark duplicate reads, samtools index
#   4. MAPQ filtering        remove reads with mapping quality < 20 (samtools -q 20)
#   5. bamUtil (v1.0.14)     trimBam 8 (terminal 8 bp trim against deamination)
#   6. ATLAS (v2.0.0)        MLE genotype calling at 1240K targets, output PL likelihoods
#
# Outputs:
#   OUTPUT_DIR/low_coverage_processed/bam/       intermediate BAMs and metrics
#   OUTPUT_DIR/low_coverage_processed/vcf_GL/    <sample>_<cond>_<cov>.vcf.gz with PL
#
# Optional environment overrides:
#   INPUT_DIR, OUTPUT_DIR, THREADS (default 18)
# =============================================================================
set -euo pipefail

INPUT_DIR="${INPUT_DIR:-./input}"
OUTPUT_DIR="${OUTPUT_DIR:-./output}"
READS_DIR="$OUTPUT_DIR/low_coverage_reads"
OUTDIR="$OUTPUT_DIR/low_coverage_processed"

REFERENCE="$INPUT_DIR/Homo_sapiens.GRCh37.dna.primary_assembly.fa"
ADAPTERS="$INPUT_DIR/middle_adapters.fa"
PANEL_TARGET="$INPUT_DIR/1240K_target.txt"
THREADS="${THREADS:-18}"

READS_OUT="$OUTDIR/reads"
BAM_OUT="$OUTDIR/bam"
VCF_OUT="$OUTDIR/vcf_GL"
mkdir -p "$READS_OUT" "$BAM_OUT" "$VCF_OUT"

shopt -s nullglob
for r1 in "$READS_DIR"/*_R1.fq.gz; do
    sample=$(basename "$r1" _R1.fq.gz)
    r2="$READS_DIR/${sample}_R2.fq.gz"
    final_vcf="$VCF_OUT/${sample}.vcf.gz"
    [[ -f "$final_vcf" ]] && continue

    # 1. Adapter trimming.
    p1="$READS_OUT/${sample}_R1_paired.fq.gz"
    p2="$READS_OUT/${sample}_R2_paired.fq.gz"
    trimmomatic PE -threads "$THREADS" \
        "$r1" "$r2" \
        "$p1" "$READS_OUT/${sample}_R1_unpaired.fq.gz" \
        "$p2" "$READS_OUT/${sample}_R2_unpaired.fq.gz" \
        "ILLUMINACLIP:${ADAPTERS}:2:10:5"

    unsorted="$BAM_OUT/${sample}.unsorted.bam"
    sorted="$BAM_OUT/${sample}.sorted.bam"
    marked="$BAM_OUT/${sample}.marked.bam"
    filtered="$BAM_OUT/${sample}.mapq20.bam"
    masked="$BAM_OUT/${sample}.trimmed.bam"

    # 2. Alignment and coordinate sorting.
    bwa mem -t "$THREADS" -R "@RG\tID:${sample}\tSM:${sample}\tPL:ILLUMINA" \
        "$REFERENCE" "$p1" "$p2" | samtools view -S -b - > "$unsorted"
    samtools sort -@ "$THREADS" -o "$sorted" "$unsorted"
    samtools index "$sorted"

    # 3. Duplicate marking.
    picard MarkDuplicates \
        INPUT="$sorted" OUTPUT="$marked" \
        METRICS_FILE="$BAM_OUT/${sample}.duplication_metrics.txt" CREATE_INDEX=true

    # 4. Mapping-quality filter (MAPQ >= 20).
    samtools view -@ "$THREADS" -b -q 20 "$marked" | \
        samtools sort -@ "$THREADS" -O BAM -o "$filtered" -
    samtools index "$filtered"

    # 5. Terminal 8 bp trimming with bamUtil.
    bam trimBam "$filtered" "$masked" 8
    samtools index "$masked"

    # 6. ATLAS genotype likelihood calling on 1240K target sites.
    call_prefix="$BAM_OUT/${sample}_1240k_calling.vcf.gz"
    atlas call \
        --bam "$masked" --fasta "$REFERENCE" --alleles "$PANEL_TARGET" \
        --method MLE --sampleName "$sample" --out "$call_prefix" \
        --formatFields GT,AD,DP,PL --allowRefN \
        --logFile "$BAM_OUT/${sample}.atlas.log"

    raw_vcf="${call_prefix}_calls_maximumLikelihood.vcf.gz"
    bcftools view "$raw_vcf" -Oz -o "$final_vcf"
    bcftools index "$final_vcf"
done
