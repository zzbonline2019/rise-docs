#!/usr/bin/env bash
# =============================================================================
# Stage 3c: Reference preparation and genotype imputation (GLIMPSE2 v2.0.0)
#
# Pipeline:
#   Step 1 (once): GLIMPSE2_chunk + GLIMPSE2_split_reference on 1000G Phase 3 panel.
#   Step 2: Per VCF in vcf_GL (one individual-condition-coverage dataset):
#           - GLIMPSE2_phase (--input-gl) per reference chunk on chr1..22
#           - GLIMPSE2_ligate per chromosome and bcftools concat across 22 autosomes
#           - Harmonize 'chr' prefix between VCF and 1240K position list, then subset
#             to 1240K positions -> <name>_imputed_1240k.vcf.gz
#
# Inputs:
#   INPUT_DIR/reference_panel/1000GP.chr{1..22}.bcf  1000G Phase 3 reference panel
#   INPUT_DIR/genetic_maps.b37/chr{1..22}.b37.gmap.gz genetic maps (b37)
#   INPUT_DIR/1240K_positions.txt                    1240K target positions
#   OUTPUT_DIR/low_coverage_processed/vcf_GL/*.vcf.gz ATLAS likelihood VCFs
#
# Optional environment overrides:
#   INPUT_DIR, OUTPUT_DIR, PHASE_THREADS (default 1)
# =============================================================================
set -euo pipefail

INPUT_DIR="${INPUT_DIR:-./input}"
OUTPUT_DIR="${OUTPUT_DIR:-./output}"
VCF_DIR="$OUTPUT_DIR/low_coverage_processed/vcf_GL"
REF_PANEL_DIR="$INPUT_DIR/reference_panel"
MAP_DIR="$INPUT_DIR/genetic_maps.b37"
CHUNK_DIR="$OUTPUT_DIR/glimpse2_reference/1-ref_chunk"
REF_SPLIT_DIR="$OUTPUT_DIR/glimpse2_reference/2-ref_split"
POSITIONS="$INPUT_DIR/1240K_positions.txt"
CHUNK_BIN="${CHUNK_BIN:-GLIMPSE2_chunk}"
SPLIT_BIN="${SPLIT_BIN:-GLIMPSE2_split_reference}"
PHASE_BIN="${PHASE_BIN:-GLIMPSE2_phase}"
LIGATE_BIN="${LIGATE_BIN:-GLIMPSE2_ligate}"
WORKDIR="$OUTPUT_DIR/glimpse2_work"
OUTDIR="$OUTPUT_DIR/low_coverage_imputed"
PHASE_THREADS="${PHASE_THREADS:-1}"
mkdir -p "$CHUNK_DIR" "$REF_SPLIT_DIR" "$WORKDIR" "$OUTDIR"

# Step 1: Prepare the 1000G Phase 3 reference panel chunks once before imputation.
for chrom in {1..22}; do
    reference="$REF_PANEL_DIR/1000GP.chr${chrom}.bcf"
    map="$MAP_DIR/chr${chrom}.b37.gmap.gz"
    chunks="$CHUNK_DIR/chunks.chr${chrom}.txt"

    "$CHUNK_BIN" --input "$reference" --region "$chrom" --sequential \
        --map "$map" --output "$chunks"

    mkdir -p "$REF_SPLIT_DIR/chr${chrom}"
    while read -r id _ input_region output_region _; do
        [[ -z "${id:-}" ]] && continue
        printf -v id_pad "%02d" "$((10#$id))"
        "$SPLIT_BIN" --reference "$reference" --map "$map" \
            --input-region "$input_region" --output-region "$output_region" \
            --output "$REF_SPLIT_DIR/chr${chrom}/chr${chrom}_chunk_${id_pad}"
    done < "$chunks"
done

# Step 2-4: Impute each likelihood VCF, ligate chunks, merge chromosomes, subset 1240K.
shopt -s nullglob
for vcf in "$VCF_DIR"/*.vcf.gz; do
    sample=$(basename "$vcf" .vcf.gz)
    final_vcf="$OUTDIR/${sample}_imputed_1240k.vcf.gz"
    [[ -f "$final_vcf" ]] && continue

    impute_dir="$WORKDIR/$sample/impute"
    ligate_dir="$WORKDIR/$sample/ligate"
    mkdir -p "$impute_dir" "$ligate_dir"

    for chrom in {1..22}; do
        while read -r id _ input_region output_region _; do
            [[ -z "${id:-}" ]] && continue
            clean_region=${input_region//chr/}
            chr_num=${clean_region%%:*}
            interval=${clean_region#*:}
            start=${interval%-*}
            end=${interval#*-}
            printf -v id_pad "%02d" "$((10#$id))"

            ref_prefix="$REF_SPLIT_DIR/chr${chrom}/chr${chrom}_chunk_${id_pad}"
            ref_file="${ref_prefix}_${chr_num}_${start}_${end}.bin"
            out_bcf="$impute_dir/${sample}_chr${chrom}_chunk_${id_pad}.bcf"

            "$PHASE_BIN" --input-gl "$vcf" --reference "$ref_file" \
                --output "$out_bcf" --threads "$PHASE_THREADS"
            bcftools index -f "$out_bcf"
        done < "$CHUNK_DIR/chunks.chr${chrom}.txt"

        list="$ligate_dir/list.chr${chrom}.txt"
        find "$impute_dir" -name "${sample}_chr${chrom}_chunk_*.bcf" | sort -V > "$list"
        ligated="$ligate_dir/${sample}_chr${chrom}_ligated.bcf"
        "$LIGATE_BIN" --input "$list" --output "$ligated"
        bcftools index -f "$ligated"
    done

    concat_list="$ligate_dir/concat_list.txt"
    : > "$concat_list"
    for chrom in {1..22}; do
        printf '%s\n' "$ligate_dir/${sample}_chr${chrom}_ligated.bcf" >> "$concat_list"
    done

    merged="$ligate_dir/${sample}_all_chromosomes.bcf"
    bcftools concat -f "$concat_list" -Ob -o "$merged"
    bcftools index -f "$merged"

    # Match chromosome naming ('1' vs 'chr1') between merged BCF and positions file.
    first_chrom=$(bcftools index -s "$merged" | awk 'NR==1 {print $1}')
    position_input="$POSITIONS"
    if [[ "$first_chrom" == chr* ]] && ! awk 'NR==1 && /^chr/ {found=1} END{exit !found}' "$POSITIONS"; then
        position_input="$ligate_dir/positions_with_chr.txt"
        awk '{print "chr"$0}' "$POSITIONS" > "$position_input"
    elif [[ "$first_chrom" != chr* ]] && awk 'NR==1 && /^chr/ {found=1} END{exit !found}' "$POSITIONS"; then
        position_input="$ligate_dir/positions_without_chr.txt"
        sed 's/^chr//' "$POSITIONS" > "$position_input"
    fi

    bcftools view -R "$position_input" "$merged" -Oz -o "$final_vcf"
    bcftools index -f "$final_vcf"
    echo "Completed $sample -> $final_vcf"
done
