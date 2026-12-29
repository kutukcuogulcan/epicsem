"""notebooks/dil-modeli.ipynb dosyasını üretir (hücreler burada düz Python olarak durur).
Çalıştır: python3 scripts/build-llm-notebook.py"""
import json, pathlib

MD = """# Epicsem dil modeli (ChatGPT / Gemini / Claude / Google AI Overviews taklitçisi)

Küçük açık kaynak bir model (Qwen2.5-1.5B-Instruct), Epicsem'in gerçek ölçümlerindeki **soru → motor cevabı** çiftleriyle LoRA yöntemiyle eğitilir.
Sonuç **tahmindir, ölçüm değildir**; panelde "tahmini" diye gösterilir.

**Nasıl çalıştırılır**
1. Çalışma zamanı → Çalışma zamanı türünü değiştir → **T4 GPU** → Kaydet.
2. Epicsem → Müşteriler (yönetim) → **Dil modeli verisini indir** (.jsonl dosyası).
3. Çalışma zamanı → **Tümünü çalıştır**. Drive izni ister: izin ver. Dosya sorar: .jsonl dosyasını seç.
4. Sonda isabet tablosu yazar; ekran görüntüsünü Epicsem sohbetine at. Model Drive'da `epicsem-dil-modeli` klasörüne kaydedilir."""

CELL_SETUP = """!pip -q install peft trl datasets
import torch
assert torch.cuda.is_available(), "GPU yok: Çalışma zamanı → Çalışma zamanı türünü değiştir → T4 GPU seç, sonra tekrar Tümünü çalıştır."
from google.colab import drive, files
drive.mount("/content/drive")"""

CELL_DATA = """import io, json, random, re
up = files.upload()
rows = [json.loads(l) for l in io.BytesIO(next(iter(up.values()))).read().decode("utf-8").splitlines() if l.strip()]
prompts = sorted({r["prompt"] for r in rows})
print(f"{len(rows)} cevap, {len(prompts)} farklı soru, motorlar: {sorted({r['engine'] for r in rows})}")
if len(rows) < 60 or len(prompts) < 10:
    raise SystemExit("Veri az: deneme için en az 60 cevap ve 10 farklı soru gerekli. Önce birkaç GEO testi daha çalıştır.")
if len(rows) < 200 or len(prompts) < 30:
    print("DENEME EĞİTİMİ: veri az (güvenilir sonuç için 200 cevap ve 30 farklı soru gerekir); isabet düşük ve oynak çıkabilir.")
# Aynı soru ya eğitimde ya testte: model soruyu ezberleyip kendini kandırmasın.
random.seed(42); random.shuffle(prompts)
test_p = set(prompts[: max(5, len(prompts) // 10)])
train = [r for r in rows if r["prompt"] not in test_p]
test = [r for r in rows if r["prompt"] in test_p]
ENGINE = {"openai": "ChatGPT", "google": "Gemini", "anthropic": "Claude", "google_aio": "Google AI Overviews"}
def msgs(r, with_answer=True):
    m = [{"role": "system", "content": f"Sen {ENGINE.get(r['engine'], r['engine'])} gibi Türkçe cevap veriyorsun; web'de aramış gibi somut marka ve site öner."},
         {"role": "user", "content": r["prompt"]}]
    return m + ([{"role": "assistant", "content": r["answer"][:4000]}] if with_answer else [])
print(f"eğitim: {len(train)}, test: {len(test)} cevap")"""

CELL_TRAIN = """from datasets import Dataset
from peft import LoraConfig
from trl import SFTConfig, SFTTrainer
from transformers import AutoModelForCausalLM, AutoTokenizer
BASE = "Qwen/Qwen2.5-1.5B-Instruct"
tok = AutoTokenizer.from_pretrained(BASE)
model = AutoModelForCausalLM.from_pretrained(BASE, torch_dtype=torch.float16, device_map="auto")
trainer = SFTTrainer(
    model=model, processing_class=tok,
    train_dataset=Dataset.from_list([{"messages": msgs(r)} for r in train]),
    peft_config=LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05, target_modules="all-linear", task_type="CAUSAL_LM"),
    args=SFTConfig(output_dir="/content/out", num_train_epochs=2, per_device_train_batch_size=2, gradient_accumulation_steps=8,
                   learning_rate=2e-4, fp16=True, max_length=2048, logging_steps=10, save_strategy="no", report_to=[]),
)
trainer.train()
OUT = "/content/drive/MyDrive/epicsem-dil-modeli"
trainer.model.save_pretrained(OUT); tok.save_pretrained(OUT)
print("model kaydedildi:", OUT)"""

CELL_EVAL = """# İsabet: test sorularında gerçek cevapta geçen markalar (büyük harfle başlayan kelimeler) modelin cevabında da geçiyor mu?
STOP = set("Bu Bir Ve Ama Eğer Için İçin Size Sizin Ancak Ayrıca Özellikle Genel Örneğin En Daha Hangi Ne Nasıl The".split())
def brands(t): return {w for w in re.findall(r"\\b[A-ZÇĞİÖŞÜ][\\wçğıöşü&.-]{2,}", t) if w not in STOP}
trainer.model.eval(); hits = total = 0; examples = []
for r in test[:40]:
    ids = tok.apply_chat_template(msgs(r, False), add_generation_prompt=True, return_tensors="pt").to(model.device)
    with torch.no_grad():
        out = trainer.model.generate(ids, max_new_tokens=400, do_sample=False)
    gen = tok.decode(out[0][ids.shape[1]:], skip_special_tokens=True)
    real = brands(r["answer"]); hits += len(real & brands(gen)); total += len(real)
    if len(examples) < 3: examples.append((r, gen))
print(f"Gerçek cevaplardaki markaların %{100 * hits / max(total, 1):.0f}'ini model de söyledi ({hits}/{total}).")
print("Yorum: %50 üstü işe yarar, %30 altı tahmin olarak bile güvenilmez.\\n")
for r, gen in examples:
    print("SORU:", r["prompt"], f"({ENGINE.get(r['engine'])})\\nGERÇEK:", r["answer"][:500], "\\nMODEL:", gen[:500], "\\n" + "-" * 80)"""

def cell(kind, src):
    c = {"cell_type": kind, "metadata": {}, "source": src.splitlines(keepends=True)}
    if kind == "code": c.update(execution_count=None, outputs=[])
    return c

nb = {"nbformat": 4, "nbformat_minor": 5,
      "metadata": {"accelerator": "GPU", "colab": {"gpuType": "T4"}, "kernelspec": {"name": "python3", "display_name": "Python 3"}},
      "cells": [cell("markdown", MD)] + [cell("code", s) for s in (CELL_SETUP, CELL_DATA, CELL_TRAIN, CELL_EVAL)]}
p = pathlib.Path(__file__).resolve().parent.parent / "notebooks" / "dil-modeli.ipynb"
p.write_text(json.dumps(nb, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("yazıldı:", p)
