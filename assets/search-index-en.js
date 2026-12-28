window.RISE_SEARCH_INDEX = [
  {
    "title": "Overview",
    "pageTitle": "Overview",
    "url": "index.html#overview",
    "text": "RISE (Relatedness Inference through Sequence Encoding) infers genetic relatedness between two individuals from genomic data, classifying sample pairs into nine categories ranging from unrelated and first-degree relatives to 7th-degree relatives for data with limited quality such as low-coverage sequencing, elevated genotyping error rates, or ancient DNA. Its inputs are genotype probabilities GP and genetic positions across markers on the 22 autosomes, supplied upstream as a VCF file and a three-column genetic map; the converter reads GP when present and falls back to GT otherwise, producing an HDF5 directory for the model. RISE outputs the predicted relatedness class from 0 to 8 with probabilities for all nine classes, also supports exporting pairwise IBD posterior probabilities for segment extraction, and raw model logits can be obtained through a direct Python forward pass. ItemDetails Code repositoryhttps://github.com/zzbonline2019/RISE, release v0.1.1 Pre-trained weightsBundled weight RISE.pth in bare state_dict format, loaded automatically after installation, with SHA-256 7e7a7a54da54d465fa0f27ce66c3a2e2d82557618674caddf1871adf529a7cfd"
  },
  {
    "title": "Usage",
    "pageTitle": "Overview",
    "url": "index.html#usage",
    "text": "You can run RISE using Python functions imported from the package. The three chapters below cover data preparation, installation, and running the model: Data Preprocessing Install Run Each run returns the predicted relationship class and probabilities across the nine categories for every sample pair, and optionally exports pairwise IBD posterior tracks and segments derived from them. File formats, column definitions, and how to obtain raw logits are described in Output"
  },
  {
    "title": "Training",
    "pageTitle": "Overview",
    "url": "index.html#training-guide",
    "text": "Our method supports both fine-tuning on your own data and training from scratch. Training runs through rise-train or python train/train.py from the repository root, with a JSON configuration file specifying data sources, label files, epochs, and learning rate. Trained model weights can then be loaded for inference. The simulation workflow, dataset versions, annotation file formats, and downloadable scripts for training data are described in the Training Data chapter."
  },
  {
    "title": "Install",
    "pageTitle": "Install",
    "url": "Install.html#install",
    "text": "The steps below target Linux (bash shell + Conda). We recommend installing directly from our GitHub repository with pip: https://github.com/zzbonline2019/RISE. After installation, the commands rise-prepare, rise-infer, and rise-train are available from any directory. Alternatively, you can clone the source and run scripts from the repository root."
  },
  {
    "title": "Environment",
    "pageTitle": "Install",
    "url": "Install.html#environment",
    "text": "The table below lists the exact software versions verified during development and training (reference baseline, not strict minimum lower bounds). The core requirements are a working PyTorch + CUDA installation and a mamba-ssm version compatible with your PyTorch and CUDA builds. ComponentVerified versionRequirements and purpose Python3.12.13Python 3.12 recommended (create environment with python=3.12) PyTorch2.10.0+cu130Minimum constraint in requirements.txt is torch>=2.0 CUDA13.0Needed for GPU inference/training and compiling mamba kernels; must match PyTorch cuDNN9.15.1GPU deep-learning runtime library mamba-ssm2.3.1Optional CUDA acceleration, recommended for training (mamba-ssm>=2.0 in commented requirements.txt line) causal-conv1d1.6.1Mamba dependency; causal-conv1d>=1.4.0 recommended numpy2.4.3Numerical arrays (minimum constraint numpy>=1.24) h5py3.16.0HDF5 input reading (minimum constraint h5py>=3.8) tqdm4.67.3Progress bars (minimum constraint tqdm>=4.65) einops0.8.2Dependency of mamba-ssm The inference code directly depends on torch, numpy, h5py, and tqdm; training additionally benefits from mamba-ssm (and the matching causal-conv1d)."
  },
  {
    "title": "GPU and Memory Requirements",
    "pageTitle": "Install",
    "url": "Install.html#gpu-and-memory",
    "text": "Resource benchmarks for RISE training and inference were run on a single consumer-grade GPU, NVIDIA RTX 5070 with 12 GB VRAM. Measured usage is shown below: WorkloadPeak GPU memoryReference runtime Training≈ 5.3 GiB≈ 383 s per 500 pairs Inference≈ 1.26 GiB≈ 0.14 s per pair (1240K sites) Recommended minimum VRAM: ≥ 2 GB for inference (measured peak 1.26 GiB); ≥ 8 GB for training (measured peak 5.3 GiB, leaving headroom for data loading and fragmentation). CPU-only inference is supported in principle (--device cpu or automatic fallback with auto), but whole-genome pairwise computation on CPU is very slow and not recommended for production batch analyses."
  },
  {
    "title": "Installation",
    "pageTitle": "Install",
    "url": "Install.html#basic-install",
    "text": "conda create -n rise python=3.12 conda activate rise # Install PyTorch (example shows the CUDA 13.0 build; choose the index-url matching your CUDA version) pip install torch --index-url https://download.pytorch.org/whl/cu130 # Install base dependencies pip install numpy h5py tqdm einops Once the base environment is ready, install the RISE code using either of the following options: Option 1: pip install from GitHub (recommended). Prerequisite: git installed on your machine (e.g., conda install git or your OS package manager) and access to the repository. If the repository is private, use the SSH URL from an environment with authorized access: pip install \"git+https://github.com/zzbonline2019/RISE.git@v0.1.1\" After installation, three console commands are available from any directory: rise-prepare (data conversion), rise-infer (relatedness inference), and rise-train (training). You can also import the model in Python via from rise_ibd import create_ibs_mamba_model. Option 2: clone and run scripts directly (no pip install required). Run the compatibility scripts from the repository root: git clone https://github.com/zzbonline2019/RISE.git cd RISE pip install -r requirements.txt After installing dependencies this way, run python inference/prepare_data.py, python inference/predict.py, and python train/train.py from the repository root; they delegate to the exact same package implementation."
  },
  {
    "title": "mamba-ssm Extension",
    "pageTitle": "Install",
    "url": "Install.html#mamba-extension",
    "text": "mamba-ssm contains custom CUDA kernels whose prebuilt wheels are strictly bound to PyTorch version, CUDA version, Python version, and CPU architecture, making it the most error-prone part of environment setup. Official mamba repository (with installation notes): https://github.com/state-spaces/mamba Official installation guide (README Installation section): https://github.com/state-spaces/mamba#installation causal-conv1d repository: https://github.com/Dao-AILab/causal-conv1d pip install packaging ninja # Required build tools when compiling from source pip install \"causal-conv1d>=1.4.0\" pip install mamba-ssm"
  },
  {
    "title": "Common Installation Issues",
    "pageTitle": "Install",
    "url": "Install.html#mamba-issues",
    "text": "No matching prebuilt wheel found: pip install mamba-ssm falls back to building from source, which requires a local CUDA toolkit matching PyTorch and can take more than 10 minutes (normal). Add --no-build-isolation to avoid an isolated build environment with a mismatched torch version: pip install mamba-ssm --no-build-isolation Installation order: install PyTorch first, then mamba-ssm. If you later upgrade torch, reinstall both mamba-ssm and causal-conv1d. Verify the mamba kernel import: python -c \"from mamba_ssm.ops.selective_scan_interface import selective_scan_fn; print('ok')\" Printing ok confirms the accelerated kernel imports correctly. Fallback if installation fails: the model code (rise_ibd/model.py) includes a pure-PyTorch step-by-step recurrence fallback. Without mamba-ssm the model still runs (including inference) but is significantly slower; use the fallback only for small tests. A matching mamba-ssm installation is strongly recommended for real training runs."
  },
  {
    "title": "Upgrading",
    "pageTitle": "Install",
    "url": "Install.html#upgrading",
    "text": "To upgrade core dependencies, run: python -m pip install --upgrade -r requirements.txt Note: if you upgrade PyTorch, also reinstall or upgrade mamba-ssm and causal-conv1d to match it."
  },
  {
    "title": "Verifying the Installation",
    "pageTitle": "Install",
    "url": "Install.html#verification",
    "text": "Run the model smoke test (uses random mock inputs and requires no data files or pre-trained weights). After pip installation it can be run from any directory; from a source-only clone without installing, run PYTHONPATH=src python -m rise_ibd.model in the repository root: python -m rise_ibd.model It prints the parameter count and output shapes. The default model produced: Model created successfully, total parameters: 4,928,301 Output logits shape: torch.Size([2, 9]) Grade head embedding shape: torch.Size([2, 64])"
  },
  {
    "title": "Data Preprocessing",
    "pageTitle": "Data Preprocessing",
    "url": "Input_Preparation.html#input-preparation",
    "text": "Data preprocessing converts imputed VCF files into the 22 HDF5 files used by RISE for relatedness grading and IBD profile inference. It is designed for users working with low-coverage whole-genome data imputed with GLIMPSE2 or high-density SNP array data."
  },
  {
    "title": "Inference data",
    "pageTitle": "Data Preprocessing",
    "url": "Input_Preparation.html#vcf-requirements",
    "text": "RISE prefers the three genotype probability values in the VCF GP field. For low-coverage data, impute each chromosome separately with GLIMPSE2 following the official tutorial. A VCF containing only diploid GT fields can also be converted: recognized diploid GT calls become one-hot probabilities and the script prints a notice. Hard calls do not carry per-site uncertainty, so classification performance on low-coverage data decreases accordingly. Unrecognized GT strings and missing subfields are encoded as [1/3, 1/3, 1/3] and kept in the data. Each GP value must contain three finite non-negative numbers, and the converter does not renormalize GP sums to 1. For ancient DNA, downsampling to the 1240K SNP set is recommended; for SNP arrays, all array sites can be used directly. Adaptive binning maps different SNP densities onto the genetic distance scale, so users do not need to match marker density beforehand. Neither conversion nor classification filters by MAF, HWE, or sample missingness, leaving site uncertainty intact for the model. The converter requires input sites to already be biallelic SNPs with single-base REF and ALT alleles and unique physical positions within each chromosome. Multiallelic sites, indels or non-single-base alleles, duplicate physical positions, or malformed GP values cause the script to raise ValueError and reject the entire file after reading it. Clean and deduplicate input before conversion with commands such as: bcftools view -m2 -M2 -v snps input.vcf.gz -Ou | bcftools norm -d exact -Oz -o clean.biallelic.vcf.gz bcftools index -f -t clean.biallelic.vcf.gz Default conversion also requires usable sites on every autosome from 1 to 22; if any chromosome is missing, it raises ValueError. The --vcf flag accepts a single VCF file path rather than a directory. If your imputation pipeline produces one VCF per chromosome, concatenate them into one multi-chromosome file first: # If input VCFs are split by chromosome, concatenate them into one multi-chromosome VCF first ls chr*.vcf.gz | sort -V > vcf_list.txt bcftools concat -f vcf_list.txt -Oz -o merged22.vcf.gz bcftools index -t -f merged22.vcf.gz"
  },
  {
    "title": "Genetic map preparation",
    "pageTitle": "Data Preprocessing",
    "url": "Input_Preparation.html#genetic-map-requirements",
    "text": "Conversion requires --map pointing to a three-column genetic map file in chr pos cM format (chromosome, physical position in bp, cumulative genetic distance in cM). RISE does not ship a default genetic map. The map build must match the VCF build; RISE benchmarks use the GRCh37 HapMap Phase II map. With a header, columns are matched by name; without a header, columns are read in the order chr pos cM. Coordinates outside the map span take the nearest endpoint value, and distances are stored as Morgans in the output HDF5 files. The official NCBI HapMap Phase II GRCh37 archive is directly downloadable. Its raw files have four columns (Chromosome Position(bp) Rate(cM/Mb) Map(cM)), so convert them to the three-column headerless layout with the commands below: wget -O genetic_map_HapMapII_GRCh37.tar.gz https://ftp.ncbi.nlm.nih.gov/hapmap/recombination/2011-01_phaseII_B37/genetic_map_HapMapII_GRCh37.tar.gz tar -xzf genetic_map_HapMapII_GRCh37.tar.gz for c in $(seq 1 22); do awk -v c=\"$c\" 'NR > 1 && NF >= 4 { print c, $2, $4 }' \"genetic_map_GRCh37_chr${c}.txt\" done > genetic_map_hapmap2_3col.txt"
  },
  {
    "title": "Standard conversion command",
    "pageTitle": "Data Preprocessing",
    "url": "Input_Preparation.html#conversion-command",
    "text": "After pip installation, run the converter from any directory (without pip install, use python inference/prepare_data.py convert ... from the repository root in place of rise-prepare convert ...): rise-prepare convert --vcf clean.merged22.vcf.gz --map genetic_map_hapmap2_3col.txt --out my_data FlagRequiredDescription --vcf PATHYesSingle input VCF path, either .vcf or .vcf.gz --map PATHYesThree-column genetic map file chr pos cM --out DIRYesOutput HDF5 directory; writes chromosome_1.h5 through chromosome_22.h5 --chroms c1 c2 ...NoConvert only selected chromosomes, default 1–22. Alternatively run per chromosome into the same --out directory to build all 22 files; partial outputs alone cannot run full inference"
  },
  {
    "title": "Training data",
    "pageTitle": "Data Preprocessing",
    "url": "Input_Preparation.html#training-prep",
    "text": "Training uses 17 dataset versions generated by three different routes rather than one shared imputation path. ori-1240k is extracted directly from simulated VCFs at 1240K biallelic sites; RS1, RS2, and their E5 counterparts are sampled and error-augmented from whole-genome simulated HDF5 and written directly as HDF5. Only the 12 low-coverage LC sets go through read simulation, ATLAS likelihood calling, and GLIMPSE2 imputation before HDF5 conversion. The full simulation workflow and scripts are in the Training Data chapter. Beyond HDF5 data, training needs sample pairs train_pairs.npy and nine-class labels train_labels_9c.npy. Ground-truth IBD interval labels are set by the config key ibd_labels, with default example path ibd_intervals_h5map.npz. This file is read only when dense IBD loss weights are non-zero; to train without interval labels, disable those dense loss weights and the file is not loaded. Validation is a stratified holdout by all nine classes at the sample-pair level with a 9:1 ratio, using default fraction 0.1 and default seed 42, so no pair appears in both training and validation sets."
  },
  {
    "title": "Run",
    "pageTitle": "Run",
    "url": "Run.html#run",
    "text": "This page explains how to run relatedness prediction with RISE. After pip installation, use rise-infer from any directory; relative paths such as ./my_data and ./predictions.csv are resolved against the current working directory. Without pip installation, run from the repository root by replacing rise-infer with python inference/predict.py and rise-prepare with python inference/prepare_data.py."
  },
  {
    "title": "Pre-trained Weights",
    "pageTitle": "Run",
    "url": "Run.html#pre-trained-weights",
    "text": "The released weights file is RISE.pth, bundled inside the package at rise_ibd/weights/RISE.pth (source repository path: src/rise_ibd/weights/RISE.pth). It is a bare state_dict (a mapping from parameter names to tensors), loaded with strict=True and weights_only=True. When --weights is not given, rise-infer automatically loads this bundled weight file from any working directory. SHA-256 checksum: 7e7a7a54da54d465fa0f27ce66c3a2e2d82557618674caddf1871adf529a7cfd. Pass --weights PATH to use different weights instead of the bundled file. Checkpoint format mismatch rise-infer does not unwrap full training checkpoints produced by the training script (train/train.py). To load your own checkpoint_best.pth.tar, first extract its model_state_dict into a bare state_dict file with the snippet below, then pass it via --weights: import torch ckpt = torch.load('checkpoints/rise/checkpoint_best.pth.tar', map_location='cpu', weights_only=False) torch.save(ckpt['model_state_dict'], 'my_weights.pth') Then specify the file with --weights my_weights.pth. Also, the inference command builds the model with default structural settings (9 classes, channel width 256, etc.); custom structural dimensions used during training require matching adjustments in model construction."
  },
  {
    "title": "Running via Bash",
    "pageTitle": "Run",
    "url": "Run.html#bash-run",
    "text": "Step 1: Convert VCF + genetic map to HDF5 (once) rise-prepare convert --vcf in.vcf.gz --map genetic_map.txt --out my_data Step 2: Run inference. The three pair-selection flags --pair, --pairs, and --all are mutually exclusive, and exactly one is required: # Mode A: read multiple sample pairs from a file rise-infer --data my_data --pairs pairs.txt # Mode B: specify one single pair rise-infer --data my_data --pair SAMPLE_A SAMPLE_B # Mode C: all unordered pairs (no self-pairs) rise-infer --data my_data --all --out predictions.csv # Common optional flags: larger GPU batch size, explicit device, and per-bin IBD posterior export rise-infer --data my_data --pairs pairs.txt --batch-size 8 --device cuda --dense-out ibd_post/ Full parameter reference (names and defaults match the inference module): FlagDefaultDescription --data DIR./my_dataHDF5 directory (relative paths resolved from the current working directory) --weights PATHBundled RISE.pthModel weights file; must be a bare state_dict --pairs FILE(one of three, required)Sample-pair list file, two names per line (whitespace or comma separated) --pair A B(one of three)Predict a single specified pair --all(one of three)All unordered sample pairs in the dataset (n*(n-1)/2 pairs, no self-pairs) --out PATHpredictions.csvOutput CSV path for relatedness predictions --deviceautoCompute device: auto (CUDA if available else CPU), cpu, or cuda --batch-size N1Pairs per forward pass (can be increased on GPU; note the hyphen in the flag name). Pairs in one batch come from one HDF5 directory and share site count L_c --dense-out DIREmpty string (disabled)Export directory for per-pair IBD posterior NPZ files Before inference starts, all requested sample IDs are checked in one pass; missing names are reported together in a ValueError. Progress is printed during execution and the output CSV path is printed at the end. When --dense-out is set, the posterior export directory is printed as well."
  },
  {
    "title": "Running via Python",
    "pageTitle": "Run",
    "url": "Run.html#python-run",
    "text": "After pip installation, you can also construct and load the model directly in your own Python code; weights are bundled with the package: from pathlib import Path import torch import rise_ibd from rise_ibd import create_ibs_mamba_model model = create_ibs_mamba_model() weights_path = Path(rise_ibd.__file__).resolve().parent / \"weights\" / \"RISE.pth\" model.load_state_dict(torch.load(weights_path, map_location=\"cpu\", weights_only=True)) model.eval()"
  },
  {
    "title": "Batching and Memory",
    "pageTitle": "Run",
    "url": "Run.html#runtime-resources",
    "text": "With --all, the number of pairs grows as n(n-1)/2 — for example, 1,000 samples yield about 500,000 pairs. All result rows are collected in memory and written once at the end, so split very large cohorts into batches of pair lists. When GPU memory allows, increase --batch-size to improve throughput; reference peak GPU memory on a 12 GB consumer GPU is about 1.26 GiB (near small-batch settings; larger batches increase memory use accordingly)."
  },
  {
    "title": "Output",
    "pageTitle": "Output",
    "url": "Output.html#output",
    "text": "RISE produces three kinds of outputs: IBD posteriors and segments, nine-class relatedness predictions, and raw model logits. Classification CSV is written directly by rise-infer (or the compatibility script); IBD posteriors are exported as NPZ via --dense-out; logits are obtained directly from the Python forward pass."
  },
  {
    "title": "IBD Posteriors and Segments",
    "pageTitle": "Output",
    "url": "Output.html#ibd-output",
    "text": "1. Per-bin IBD posteriors (exported from the CLI): adding --dense-out ibd_post/ writes one compressed NPZ file per sample pair named <sample1>__<sample2>.npz (two underscores in the middle) into the specified directory. Each NPZ contains keys for chromosomes 1–22 (where c in the table below runs from 1 to 22): KeyShape / unitMeaning chr{c}_prob[N_c, 3]Three-state posterior per bin on that chromosome, ordered [IBD0, IBD1, IBD2] chr{c}_bin_lo_morgan, chr{c}_bin_hi_morgan[N_c], MorgansCumulative genetic start and end coordinate of each bin chr{c}_bin_lo_bp, chr{c}_bin_hi_bp[N_c], bpPhysical start and end coordinate of each bin; written only when positions exists in the HDF5 Bins are produced at the native 1 cM scale with adjacent bins overlapping by one site. Bin width adapts to marker density on the chromosome (target 1 cM, falling back to 128 sites if density cannot be estimated). Reading example: import numpy as np d = np.load(\"ibd_post/SAMPLE_A__SAMPLE_B.npz\") prob_chr1 = d[\"chr1_prob\"] # [N_1, 3]: [P(IBD0), P(IBD1), P(IBD2)] lo_cM = d[\"chr1_bin_lo_morgan\"] * 100.0 # convert Morgans to cM for readability hi_cM = d[\"chr1_bin_hi_morgan\"] * 100.0"
  },
  {
    "title": "Extracting IBD Segments from Posteriors",
    "pageTitle": "Output",
    "url": "Output.html#ibd-segments",
    "text": "The inference command exports per-bin posterior NPZ files rather than a segment table. The post-processing script below extracts segments using the paper evaluation criterion: a bin is called shared when 1 minus its IBD0 posterior is at least 0.9, assigned to IBD1 or IBD2 according to the larger of the two posteriors, and merged only with adjacent bins of the same state before a minimum-length filter is applied. import csv import os import numpy as np def extract_segments(prob, lo_m, hi_m, threshold=0.9, min_cm=8.0): p_shared = 1.0 - prob[:, 0] state = prob[:, 1:].argmax(axis=1) + 1 called = p_shared >= threshold rows, i, n = [], 0, len(called) while i < n: if not called[i]: i += 1 continue j = i while j + 1 < n and called[j + 1] and state[j + 1] == state[i]: j += 1 start_cM, end_cM = float(lo_m[i]) * 100.0, float(hi_m[j]) * 100.0 length_cM = end_cM - start_cM if length_cM >= min_cm: rows.append((int(state[i]), start_cM, end_cM, length_cM, float(p_shared[i:j + 1].mean()))) i = j + 1 return rows npz_dir = \"ibd_post\" out_csv = \"ibd_segments.csv\" header = [\"sample1\", \"sample2\", \"ch\", \"state\", \"start_cM\", \"end_cM\", \"length_cM\", \"mean_prob\"] with open(out_csv, \"w\", newline=\"\", encoding=\"utf-8\") as f: writer = csv.writer(f) writer.writerow(header) for fn in sorted(os.listdir(npz_dir)): if not fn.endswith(\".npz\"): continue s1, s2 = fn[:-4].split(\"__\", 1) with np.load(os.path.join(npz_dir, fn)) as z: for c in range(1, 23): for st, a, b, L, mp in extract_segments( z[f\"chr{c}_prob\"], z[f\"chr{c}_bin_lo_morgan\"], z[f\"chr{c}_bin_hi_morgan\"], threshold=0.9, min_cm=8.0, ): label = \"IBD1\" if st == 1 else \"IBD2\" writer.writerow([s1, s2, c, label, f\"{a:.4f}\", f\"{b:.4f}\", f\"{L:.4f}\", f\"{mp:.4f}\"]) Criterion and length note The script defaults of threshold 0.9 and minimum length 8 cM match the paper evaluation criterion, under which segment precision stayed above 0.99 across 0.5%–5% genotyping error rates and retaining segments longer than 8 cM is recommended. Lowering the threshold or merging across IBD states produces different precision from the reported figures. Adjacent bins overlap by one site, so boundary overlaps can be merged or trimmed in downstream analysis as needed."
  },
  {
    "title": "Classification Results (CSV)",
    "pageTitle": "Output",
    "url": "Output.html#classification-output",
    "text": "By default, classification results are written to predictions.csv in the current directory (change the path with --out). The file is UTF-8 CSV with one row per sample pair and 13 columns: sample1,sample2,pred_class,pred_label,p_unrelated,p_PO,p_FS,p_2nd,p_3rd,p_4th,p_5th,p_6th,p_7th ColumnMeaning sample1, sample2Sample IDs of the pair pred_classPredicted class index, integer 0–8 (argmax of probabilities) pred_labelPredicted label string (such as PO or unrelated; see table below) p_unrelated … p_7thSoftmax probabilities for the nine classes in order 0–8, rounded to 4 decimal places when written Exact mapping between class indices and label strings: Class IDLabel / probability columnMeaningExpected kinship θ (reference) 0unrelated / p_unrelatedUnrelated0 1PO / p_POParent–offspring0.25 2FS / p_FSFull siblings0.25 32nd / p_2nd2nd-degree relatives0.125 43rd / p_3rd3rd-degree relatives0.0625 54th / p_4th4th-degree relatives0.03125 65th / p_5th5th-degree relatives0.015625 76th / p_6th6th-degree relatives0.0078125 87th / p_7th7th-degree relatives0.00390625 Note that PO (class 1) and FS (class 2) are two separate output classes even though both are first-degree relatives. Expected θ is for interpreting degree of relatedness only. Because probability columns are rounded to 4 decimals, row sums may occasionally differ from 1 by a tiny rounding remainder."
  },
  {
    "title": "Logits",
    "pageTitle": "Output",
    "url": "Output.html#logits-output",
    "text": "The first value returned by the model forward pass is logits (unnormalized scores before softmax), with shape [B, 9] where B is the number of sample pairs in the batch. The nine probability columns in the CSV are computed as torch.softmax(logits.float(), dim=-1) and rounded to 4 decimals. How to obtain raw logits The current inference CLI only writes the probability CSV (and optional posterior NPZ files); there is no CLI switch to export logits directly. To save unrounded raw scores (for threshold calibration, temperature scaling, or verifying probabilities), use the Python code below. import numpy as np import torch # model: a model with pre-trained weights loaded, set to evaluation mode # model_input: one batch of data prepared in the expected model input format model.eval() with torch.no_grad(): logits = model(model_input)[0].float().cpu().numpy() # shape [B, 9] np.save(\"logits.npy\", logits) # row order matches the input sample-pair order # Optional: verify softmax probabilities and predicted classes yourself probs = np.exp(logits - logits.max(axis=1, keepdims=True)) probs /= probs.sum(axis=1, keepdims=True) pred_class = probs.argmax(axis=1)"
  },
  {
    "title": "Training Data",
    "pageTitle": "Training Data",
    "url": "Training_Data.html#training-data",
    "text": ""
  },
  {
    "title": "Training Data Preparation",
    "pageTitle": "Training Data",
    "url": "Training_Data.html#training-data",
    "text": "Training data combine pedigree simulation, SNP augmentation, and low-coverage sequencing simulation, giving simulated individuals clean reference versions, resampled and error-augmented versions, and multiple low-coverage versions across damage and depth settings. The organized scripts below keep the original parameters and seeds and can be downloaded individually."
  },
  {
    "title": "1. Pedigree Simulation and Ground Truth",
    "pageTitle": "Training Data",
    "url": "Training_Data.html#pedigree-sim",
    "text": "Using ped-sim v1.4.5, five pedigrees with identical five-generation structures were built from a founder pool of 208 Han Chinese individuals from populations CHB and CHS in the 1000 Genomes Project. Each pedigree randomly sampled 14 founders and produced 52 descendants through simulated meioses with sex-specific recombination maps and crossover interference. Pedigree relationships yielded 6,630 related pairs across PO, FS, and 2nd- through 7th-degree classes. Unrelated pairs between different pedigrees were subsampled to the same size of 6,630 pairs, totaling 13,260 sample pairs. Label 0 denotes unrelated pairs and labels 1 to 8 denote the eight related categories."
  },
  {
    "title": "2. Original 1240K Data and SNP Augmentation",
    "pageTitle": "Training Data",
    "url": "Training_Data.html#ori-and-rs",
    "text": "Genotypes were extracted for each descendant at the 1,100,820 biallelic autosomal SNPs in the 1240K panel to form ori-1240k. Two additional SNP sets RS1 and RS2 were randomly sampled from whole-genome simulated genotypes and given error-augmented counterparts. DatasetSite countConstruction ori-1240k1,100,820 biallelic SNPsPanel positions extracted with biallelic filtering and no added error RS1 and RS21,240,000 SNPs eachSampled proportionally across chromosomes with seeds 274 and 411 RS1-E5 and RS2-E5Same sites as their RS set5% single-allele flip error with base error seed 123 The panel SNP count of ori-1240k and the target resampled count of each RS set are distinct quantities. pedigree_and_1240k.sh simulates without extra error or missingness at seed 42 with phase preserved; RS_augmentation.py writes HDF5 files directly and refuses to overwrite existing files."
  },
  {
    "title": "3. Low-Coverage Simulation, Processing, and Imputation",
    "pageTitle": "Training Data",
    "url": "Training_Data.html#lc-sim",
    "text": "Paired-end reads were simulated with NGSNGS v0.9.2.2 under three damage conditions crossed with four depths of 0.1×, 0.5×, 1×, and 2×, yielding 12 low-coverage datasets per individual at seed 42. ConditionFragment lengthDamage model parameters modern-l 150None degraded A-ld norm,80,20 with mean 80 bp and SD 20 bpIllumina,0.01,0.52,0.42,0.0097 degraded B-ld norm,40,10 with mean 40 bp and SD 10 bpIllumina,0.024,0.36,0.68,0.0097 Reads were trimmed with Trimmomatic v0.39 and aligned to GRCh37 with BWA-MEM v0.7.19, followed by Picard MarkDuplicates. Reads with mapping quality below 20 were removed and the terminal 8 bp trimmed with bamUtil v1.0.14 trimBam. ATLAS v2.0.0 then performed maximum-likelihood calling at 1240K sites to produce VCFs with PL likelihoods. GLIMPSE2 v2.0.0 imputed these likelihoods against the 1000G Phase 3 reference panel and GRCh37 genetic map, merged chromosomes, harmonized chromosome name prefixes, and extracted 1240K sites."
  },
  {
    "title": "4. Dataset Summary and Script Downloads",
    "pageTitle": "Training Data",
    "url": "Training_Data.html#dataset-summary-and-code",
    "text": "Each simulated individual has 17 datasets: one ori-1240k set, four RS and E5 sets, and twelve low-coverage sets. For training over 13,260 pairs, all are converted to the HDF5 input format used by the model. ScriptStageInputs and outputs pedigree_and_1240k.shPedigree simulation and ori-1240k extractionReads pedigree definition, maps, interference parameters, and founder VCF; outputs descendant and ori-1240k VCFs RS_augmentation.pyRS1 and RS2 resampling with E5 versionsReads whole-genome HDF5 and writes four per-chromosome HDF5 directories directly low_coverage_simulation.shLow-coverage read simulationReads descendant VCF, GRCh37 reference, and quality profiles; writes 12 paired-end FASTQ sets per individual low_coverage_process.shRead processing and likelihood callingPerforms adapter trimming, alignment, duplicate marking, quality filtering, terminal trimming, and calling; outputs PL VCFs low_coverage_imputation.shImputation and 1240K site extractionReads likelihood VCFs, reference panel, and maps; outputs imputed 1240K VCFs run_all.shRun all five stages sequentiallyRuns the five scripts in order once input prerequisites are in place See the script README for the input directory tree, path and thread overrides, and run commands. HDF5 step between stages 1 and 2: Stage 1 writes sim_sample_descendants.vcf.gz, already filtered to biallelic SNPs. Convert it with rise-prepare convert and a three-column map into the ./input/sim_sample_WG_h5 directory needed by stage 2; deduplicate positions first if any duplicates exist. Family count and .def file: the sample-name pattern in pedigree_and_1240k.sh selects generation 2–5 descendants from all families defined in the pedigree definition file. The 6,630 related training pairs come from 5 families, whereas a 10-family definition produces 10 families. Make sure your .def file defines exactly the target 5 five-generation families, or restrict pair sampling downstream to those 5 families. Remaining steps from scripts to rise-train: the scripts write VCFs for ori-1240k and LC sets plus four RS HDF5 directories. Before running rise-train, convert the ori-1240k and 12 LC VCFs to HDF5 with rise-prepare convert so together with the four RS HDF5 sets you have 17 source directories; generate pair, nine-class label, and optional IBD interval label files; and set source_dirs, sources, micro_batches, and label paths in a JSON config. Scope of command-line arguments: run_all.sh forwards positional arguments only to stage 2 (RS_augmentation.py). For the shell stages, override paths and thread counts via environment variables such as INPUT_DIR, OUTPUT_DIR, and THREADS."
  },
  {
    "title": "Notes / FAQ",
    "pageTitle": "Notes / FAQ",
    "url": "FAQ.html#faq",
    "text": "Usage notes and frequently asked questions about data preparation, running the model, and interpreting results."
  },
  {
    "title": "Should I keep all sites for whole-genome sequencing data?",
    "pageTitle": "Notes / FAQ",
    "url": "FAQ.html#wgs-1240k",
    "text": "Extracting sites of the 1240K SNP set is recommended. Inference does not randomly subsample sites (it bins adaptively at roughly 1 cM by marker density), so the input site set directly affects runtime and binning. Restricting input to the same 1240K configuration used in training and benchmarks reduces compute cost and matches the training input distribution. Use a genetic map matching the same genome build (GRCh37 HapMap Phase II recommended) and make sure only biallelic SNPs are retained."
  },
  {
    "title": "What SNP array data works well, and should I apply MAF filtering?",
    "pageTitle": "Notes / FAQ",
    "url": "FAQ.html#array-and-maf",
    "text": "RISE is well suited to high-density SNP array data: provide all sites of the panel. In addition to 1240K, other common SNP panels were evaluated in the paper. Important MAF (minor allele frequency) filtering is unnecessary and not recommended. The converter itself does not perform MAF, missingness, or HWE filtering, and the model was trained on unfiltered site sets in which low-frequency variants still carry relatedness information. Removing sites by a MAF cutoff beforehand shifts input composition away from what the model expects. Note, however, that no biological QC does not mean data quality does not matter: multiallelic sites, indels, duplicate physical positions, or malformed GP values cause the entire file to be rejected. Perform this basic site cleaning before conversion."
  },
  {
    "title": "Should I fine-tune for custom populations or SNP panels?",
    "pageTitle": "Notes / FAQ",
    "url": "FAQ.html#transfer-learning",
    "text": "For custom-designed SNP panels or data from specific population backgrounds, evaluate the pre-trained model on your own data first; if performance does not meet your needs, fine-tune with your own labeled data (training command rise-train after pip installation, or train/train.py in the repository). Configuration: training accepts a JSON file via --config your_config.json to override built-in defaults, including data sources source_dirs, pairs train_pairs, labels train_labels, teacher/student pairings micro_batches, and loss weights. Precedence is CLI overrides above JSON, and JSON above built-in defaults. Without IBD interval labels: if your training data lacks ground-truth interval labels, disable the corresponding dense loss weights in your configuration so missing labels are not mistaken for zero sharing. Fine-tuning weight initialization 1) The training script trains from random initialization by default and does not automatically load the pre-trained weights RISE.pth. Its --resume option only accepts a full training checkpoint containing model weights, optimizer state, and epoch — do not pass a bare state_dict file to it. To fine-tune starting from released weights, load the state dict into the model explicitly in your training setup via model.load_state_dict(...) (from a source checkout, weight path is src/rise_ibd/weights/RISE.pth). Official fine-tuning config template: Use the ready-made repository files example_custom_config.json (two-source example with IBD label losses disabled) and default_config.json (full default multi-source configuration)2) After fine-tuning, before running prediction, extract model_state_dict into a bare state_dict file as described in Pre-trained Weights."
  },
  {
    "title": "Is phasing required? What if I only have GT and no GP?",
    "pageTitle": "Notes / FAQ",
    "url": "FAQ.html#phasing-gt-gp",
    "text": "Phasing is not required; unphased genotype probabilities (GP) are sufficient. The converter also accepts VCFs containing only GT: recognized diploid GT calls (0/0, 0/1, etc.) are converted to one-hot probabilities and a notice is printed. However, hard calls lose genotype uncertainty and are not recommended for low-coverage or high-error data. Unrecognized GT strings (such as haploid calls) are encoded as missing probabilities [1/3, 1/3, 1/3]. Also note that the converter does not rescale GP values whose sum differs from 1 — make sure upstream GP probabilities are well formed."
  },
  {
    "title": "Which chromosomes are supported, and what minimum coverage is needed?",
    "pageTitle": "Notes / FAQ",
    "url": "FAQ.html#chromosome-depth",
    "text": "The converter processes autosomes 1–22 only, skipping X, Y, MT, and out-of-range numbers. Inference requires all 22 HDF5 files (chromosome_1.h5 through chromosome_22.h5) to be present. Output produced with a subset via --chroms is for debugging only and cannot run full inference directly. Recommended data-quality limits (from paper benchmarks): imputed 0.5× coverage still yields stable performance, whereas at 0.1× all methods approach the majority-class baseline and results should not be used for firm conclusions. Genotyping errors of 0.5%–2% are handled robustly; performance drops at 5% error rate."
  },
  {
    "title": "Does changing --batch-size change prediction results?",
    "pageTitle": "Notes / FAQ",
    "url": "FAQ.html#batch-size-effect",
    "text": "Generally it does not change prediction conclusions. Batch size only affects how many pairs are processed at once and how much memory is used; tiny floating-point rounding differences are possible, but input sites and binning are not changed by it."
  },
  {
    "title": "Troubleshooting",
    "pageTitle": "Notes / FAQ",
    "url": "FAQ.html#troubleshooting",
    "text": "Symptom or errorCause and solution Conversion fails and rejects the whole VCFThe file may contain multiallelic sites, indels, non-single-base alleles, duplicate positions, or malformed GP values. Filter and deduplicate with tools such as bcftools before converting FileNotFoundError: HDF5 file not foundThe directory passed to --data is missing one or more of the 22 chromosome HDF5 files, or the working directory is wrong ValueError: Sample names not found in dataSample IDs in the pair list are absent from HDF5 sample_names; the exception lists all missing IDs — check case sensitivity and prefixes Line must contain exactly two sample namesA line in pairs.txt does not have exactly two fields, commonly because a label column was appended; remove the extra column load_state_dict reports missing or unexpected keys--weights was given a full training checkpoint wrapper or weights from a non-default model architecture. Extract a bare state_dict (see Run page) Runs very slowly, or mamba kernel CUDA errorsEither mamba-ssm acceleration was not loaded (pure-PyTorch fallback active) or its torch/CUDA build mismatches your PyTorch version. Run the verification commands on the Install page For contact details and issue reporting, see About the Lab and Contact."
  },
  {
    "title": "About the Lab",
    "pageTitle": "About the Lab",
    "url": "Lab.html#lab",
    "text": ""
  },
  {
    "title": "Laboratory Introduction",
    "pageTitle": "About the Lab",
    "url": "Lab.html#about-lab",
    "text": "To be added: Laboratory profile [TODO: Laboratory or group name, affiliated institution, research areas, and a 150–300 word introduction] Laboratory name[TODO: Official English name of the laboratory] Affiliation[TODO: Department, institute, university, and optional address] Principal investigator[TODO: Principal investigator name and title] Lab homepage[TODO: Laboratory or group website URL]"
  },
  {
    "title": "Contact",
    "pageTitle": "About the Lab",
    "url": "Lab.html#contact",
    "text": "If you encounter a bug when using RISE, have questions about input formats or parameters, or wish to discuss collaborations, please reach out through the channels below. GitHub repository: https://github.com/zzbonline2019/RISE Bug reports and questions (Issues): https://github.com/zzbonline2019/RISE/issues. When opening an issue, please include your data type (WGS or SNP array, panel name), Python, PyTorch, and mamba-ssm versions, the full error log, and the exact command you ran. Email: [TODO: Contact email address(es); standard @ format or name AT domain format is fine] Other collaboration contacts: [TODO: Optional additional collaboration contact information]"
  },
  {
    "title": "Authors and Acknowledgments",
    "pageTitle": "About the Lab",
    "url": "Lab.html#authors-acknowledgments",
    "text": "Authors and affiliations: [TODO: Full author list, affiliation numbering, and corresponding author(s)] Funding and acknowledgments: [TODO: Grant numbers and funding agencies, or people/institutions to acknowledge (can be removed if not needed)]"
  },
  {
    "title": "License",
    "pageTitle": "About the Lab",
    "url": "Lab.html#license",
    "text": "License for code and model weights: [TODO: Software license (such as MIT or GPL-3.0) and terms for model weights or data usage]"
  }
];
