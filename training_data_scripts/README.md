# RISE 训练数据准备脚本说明 / Training Data Preparation Scripts

本目录为整理后的训练数据模拟与增强脚本。默认参数、随机种子、工具调用参数与原始脚本完全一致；只是将路径和线程数改为可通过环境变量或命令行参数覆盖，并补充了注释。

All default parameters, random seeds, and tool flags match the original scripts. Only paths and thread counts are exposed as optional overrides.

## 脚本执行顺序 / Execution order

| 顺序 | 脚本 | 工具版本 | 作用与主要输出 |
|---|---|---|---|
| 1 | `pedigree_and_1240k.sh` | ped-sim v1.4.5, bcftools | 模拟 5 个五代家系并提取第 2–5 代个体；输出后代全位点 VCF 和 `ori-1240k.vcf.gz`（1240K 面板双等位位点） |
| 2 | `RS_augmentation.py` | Python + h5py + numpy | 从全基因组 HDF5 中按染色体比例随机抽取两套各 1,240,000 个 SNP（RS1、RS2，种子 274/411），并生成 5% 等位基因翻转版本 RS1-E5、RS2-E5（直接输出 HDF5） |
| 3 | `low_coverage_simulation.sh` | NGSNGS v0.9.2.2 | 按 3 种损伤条件（modern / degraded A / degraded B）× 4 个深度（0.1× / 0.5× / 1× / 2×）模拟双端 reads，每个体 12 套 LC 数据 |
| 4 | `low_coverage_process.sh` | Trimmomatic v0.39, BWA-MEM v0.7.19, Picard, samtools, bamUtil v1.0.14, ATLAS v2.0.0 | 去接头 → 比对 GRCh37 → 去重复（Picard MarkDuplicates）→ MAPQ ≥ 20 过滤 → 末端 8 bp 修剪（`bam trimBam 8`）→ ATLAS MLE 输出 1240K 位点 PL 似然 |
| 5 | `low_coverage_imputation.sh` | GLIMPSE2 v2.0.0, bcftools | 用 1000G Phase 3 参考面板做 chunk/split/phase/ligate 填充，跨染色体合并、对齐 `chr` 前缀后子集到 1240K 位点 |
| 一键顺序执行 | `run_all.sh` | — | 依次调用以上 5 个脚本（运行前需先准备好第 2 步所需的 `input/sim_sample_WG_h5`） |

## 输入目录结构（默认 `./input`，可用环境变量 `INPUT_DIR` 覆盖）

```text
input/
├── family_sim.def                                  # ped-sim 家系结构定义
├── refined_mf.simmap                               # 性别特异重组图谱
├── nu_p_campbell.tsv                               # 交换干涉参数
├── merged_CHB_CHS.vcf.gz (+ .tbi)                  # 208 名 CHB/CHS 创始人池基因型
├── CHB_CHS_sample_sex.txt                          # 创始人性别标签
├── 1240K_positions.txt                             # 1240K 面板位点坐标
├── 1240K_target.txt                                # ATLAS 使用的目标位点文件
├── sim_sample_WG_h5/                               # 全基因组模拟基因型的 HDF5（供 RS_augmentation.py）
│   ├── chromosome_1.h5 ... chromosome_22.h5
├── Homo_sapiens.GRCh37.dna.primary_assembly.fa     # GRCh37 参考基因组（需 bwa 索引）
├── AccFreqL150R1.txt, AccFreqL150R2.txt            # NGSNGS 碱基质量分布文件
├── middle_adapters.fa                              # Trimmomatic 接头序列
├── reference_panel/1000GP.chr{1..22}.bcf           # 1000G Phase 3 单倍型参考面板
└── genetic_maps.b37/chr{1..22}.b37.gmap.gz         # GRCh37 遗传图谱
```

## 常用运行方式

单独运行第 1 步（默认路径）：
```bash
bash pedigree_and_1240k.sh
```

自定义输入输出目录与线程数：
```bash
INPUT_DIR=/data/input OUTPUT_DIR=/data/out THREADS=16 bash low_coverage_simulation.sh
```

运行 RS 位点增强（参数均与默认值一致，可按需覆盖）：
```bash
python3 RS_augmentation.py --src-h5 ./input/sim_sample_WG_h5 --outdir ./output/RS_augmentation
```

生成全套 5 类高/低质量 HDF5 数据后，可用模型自带的 `rise-prepare convert` 将 VCF 转换为模型输入 HDF5，并在训练配置中通过 `source_dirs`、`train_pairs`、`train_labels` 指定。


## 五步脚本跑完之后的剩余步骤

本目录脚本负责生成模拟数据本身，**不会自动生成训练标签文件或默认的 17 源训练目录结构**。跑完脚本后还需完成以下步骤再启动 `rise-train`：

1. **准备第 2 步前置 HDF5（在跑第 2 步之前完成）**：第 1 步产出的 `sim_sample_descendants.vcf.gz` 已按双等位 SNP 过滤，可用 `rise-prepare convert --vcf ... --map ... --out ./input/sim_sample_WG_h5` 转换成第 2 步读取的全基因组 HDF5（若有个别重复物理坐标请先 `bcftools` 去重）。
2. **核对 `.def` 家系数**：`pedigree_and_1240k.sh` 的样本名正则会选中 def 文件里所有第 2–5 代后代。训练的 6,630 对有亲缘对对应 **5 个家系**（`5 × C(52,2) = 6,630`）；若你的 `family_sim.def` 是 `def fam 10 5` 模板，会产出 10 个家系。请让 def 只定义目标 5 个五代家系，或在后续生成配对时只取目标 5 个家系。
3. **补齐 17 套 HDF5 来源**：ori-1240k 与 12 套 LC 填充后的 VCF 用 `rise-prepare convert` 分别转成 HDF5，连同第 2 步直接写出的 RS1、RS2、RS1-E5、RS2-E5 四组 HDF5 组成 17 套来源目录。
4. **生成标注与 JSON 配置**：生成 `train_pairs`（样本对）与 `train_labels`（0–8 标签）；仅在开启稠密 IBD 损失时准备 `ibd_labels` 区间 NPZ。在 JSON 配置里指定 `source_dirs`、`sources`、`micro_batches`、`train_pairs`、`train_labels` 等后运行 `rise-train`。

### `run_all.sh` 的参数传递范围

`run_all.sh` 的 `"$@"` 只转发给第 2 步的 `RS_augmentation.py`；其余四个 shell 步骤不接收这些位置参数，请统一通过环境变量 `INPUT_DIR`、`OUTPUT_DIR`、`THREADS` 等控制各步骤路径与线程。
