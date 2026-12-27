"""notebooks/atif-modeli.ipynb dosyasını üretir (hücreler burada düz Python olarak durur, defter elle düzenlenmez).
Çalıştır: python3 scripts/build-citation-notebook.py"""
import json, pathlib

MD_INTRO = """# Epicsem atıf modeli

Soru: **AI motoru web aramasında bulduğu bir sayfayı cevabında kaynak gösterir mi?**

Veri: Epicsem'in gerçek ölçümleri. Motorun bulduğu sayfalardan kaynak gösterdikleri `cited=1`, göstermedikleri `cited=0`.
Özellikler sayfanın kendisinden çıkar (kelime sayısı, SSS, tablo, şema, soru-sayfa eşleşmesi, alıntılanabilirlik kontrolleri).

Yöntem kaynakları: GEO (Aggarwal vd., KDD 2024, arXiv 2311.09735); retrieved vs cited lojistik regresyon (arXiv 2610.30365);
soru-sayfa eşleşmesi (arXiv 2610.15033); aday havuzu + gradient boosting (arXiv 2610.15382).

**Nasıl çalıştırılır:** Yönetim sayfasından CSV'yi indir → Çalışma zamanı → Tümünü çalıştır → dosya sorulunca CSV'yi seç.
En sonda `model.json` iner; onu Epicsem sohbetine yükle. GPU gerekmez."""

CELL_LOAD = """import io, json, os, datetime
import numpy as np, pandas as pd

try:
    from google.colab import files  # Colab: dosya seçtirir
    up = files.upload()
    df = pd.read_csv(io.BytesIO(next(iter(up.values()))))
except ImportError:  # yerelde: CSV_PATH ortam değişkeni
    df = pd.read_csv(os.environ.get("CSV_PATH", "epicsem-atif-ornekleri.csv"))

META = ["id", "engine", "prompt", "url", "domain", "created_at", "cited"]
FEATURES = [c for c in df.columns if c not in META]
df[FEATURES] = df[FEATURES].apply(pd.to_numeric, errors="coerce").fillna(0)
print(f"{len(df)} örnek, {int(df.cited.sum())} kaynak gösterildi (%{100 * df.cited.mean():.1f}), {df.prompt.nunique()} farklı soru, {len(FEATURES)} özellik")"""

CELL_TRAIN = """from sklearn.model_selection import GroupShuffleSplit
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

if len(df) < 300 or df.cited.nunique() < 2 or df.prompt.nunique() < 10:
    raise SystemExit("Veri az: en az 300 örnek, iki sınıf ve 10 farklı soru gerekli. Birkaç gün sonra tekrar indir.")

# Aynı sorunun örnekleri ya eğitimde ya testte: model soruyu ezberleyip kendini kandırmasın.
tr, te = next(GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=42).split(df, df.cited, df.prompt))
Xtr, Xte, ytr, yte = df.iloc[tr][FEATURES], df.iloc[te][FEATURES], df.cited.iloc[tr], df.cited.iloc[te]
if yte.nunique() < 2:
    raise SystemExit("Test kümesinde tek sınıf kaldı; daha çok veri gerekli.")

scaler = StandardScaler().fit(Xtr)
lr = LogisticRegression(class_weight="balanced", max_iter=5000).fit(scaler.transform(Xtr), ytr)
auc_lr = roc_auc_score(yte, lr.predict_proba(scaler.transform(Xte))[:, 1])
auc_gb = roc_auc_score(yte, HistGradientBoostingClassifier(class_weight="balanced", random_state=42).fit(Xtr, ytr).predict_proba(Xte)[:, 1])
auc_base = roc_auc_score(yte, Xte["citability"]) if "citability" in FEATURES else float("nan")

print("AUC: 0,5 = yazı tura, 1,0 = kusursuz. 'Kaynak gösterilen bir sayfayı gösterilmeyenden doğru ayırma' oranı.")
print(f"  Bugünkü elle yazılmış alıntılanabilirlik puanı : {auc_base:.3f}")
print(f"  Lojistik regresyon (açıklanabilir, Epicsem'e gider): {auc_lr:.3f}")
print(f"  Gradient boosting (karşılaştırma için)          : {auc_gb:.3f}")
if auc_lr < 0.6:
    print("UYARI: Model yazı turadan pek iyi değil. Yayınlama; daha çok veri topla.")"""

CELL_EXPLAIN = """coef = pd.Series(lr.coef_[0], index=FEATURES).sort_values()
print("Kaynak gösterilme ihtimalini en çok ARTIRANLAR:")
print(coef.tail(8)[::-1].round(3).to_string())
print()
print("En çok AZALTANLAR:")
print(coef.head(5).round(3).to_string())"""

CELL_EXPORT = """model = {
    "type": "logreg",
    "features": FEATURES,
    "mean": scaler.mean_.round(6).tolist(),
    "scale": scaler.scale_.round(6).tolist(),
    "coef": lr.coef_[0].round(6).tolist(),
    "intercept": round(float(lr.intercept_[0]), 6),
    "auc": round(float(auc_lr), 4),
    "baselineAuc": None if np.isnan(auc_base) else round(float(auc_base), 4),
    "samples": int(len(df)),
    "trainedAt": datetime.date.today().isoformat(),
}
with open("model.json", "w") as f:
    json.dump(model, f, ensure_ascii=False)
print(f"model.json hazır (AUC {model['auc']}, {model['samples']} örnek).")
try:
    files.download("model.json")
except NameError:
    pass"""

def code(src):
    return {"cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [], "source": src.splitlines(keepends=True)}

nb = {
    "nbformat": 4,
    "nbformat_minor": 5,
    "metadata": {"kernelspec": {"name": "python3", "display_name": "Python 3"}, "language_info": {"name": "python"}},
    "cells": [{"cell_type": "markdown", "metadata": {}, "source": MD_INTRO.splitlines(keepends=True)}] + [code(c) for c in (CELL_LOAD, CELL_TRAIN, CELL_EXPLAIN, CELL_EXPORT)],
}
out = pathlib.Path(__file__).resolve().parent.parent / "notebooks" / "atif-modeli.ipynb"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(nb, ensure_ascii=False, indent=1) + "\n")
print(f"yazıldı: {out}")
