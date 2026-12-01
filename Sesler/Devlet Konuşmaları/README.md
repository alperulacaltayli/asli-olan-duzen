# Devlet Konuşmaları — Ses Üretim ve Arşiv Rehberi

Bu klasör, Aslı Olan Düzen evrenindeki Türk ve Alman devlet adamlarının konuşmaları için ayrılmıştır.

## Klasör düzeni

- `Sesler/Devlet Konuşmaları/Türk/`
- `Sesler/Devlet Konuşmaları/Alman/`

Ses dosyalarını MP3 olarak bu klasörlere koy. Dosya adlarında tarih ve kısa başlık kullan:
`1985-03-12-selim-arkan-ulusa-seslenis.mp3`

## Kayıt hazırlama sırası

1. Konuşmanın tarihini, konuşmacısını, makamını ve olay bağlamını belirle.
2. Metni yaz; gerçek tarihî olaylara ait iddiaları kaynakla doğrula.
3. Seslendirmeyi üret. Kurgusal karakterlerde karaktere uygun sentetik ses kullanılabilir.
4. Gerçek tarihî kişilerin konuşmaları canlandırılıyorsa, kişinin gerçek sesiymiş gibi sunma veya birebir ses taklidi yapma. Genel/lisanslı bir sentetik ses kullan ve kaydı açıkça **Yapay zekâ ile canlandırma** olarak işaretle.
5. Sesin başına kısa bir radyo anonsu, sonuna gerekiyorsa yayın kapanışı ekle. Dönem efekti ölçülü kullan; konuşmanın anlaşılabilirliğini bozma.
6. MP3 dosyasını yukarıdaki ülke klasörüne koy ve aşağıdaki kayıt şemasına göre `audio.json` içine bir nesne ekle.

## audio.json kayıt şeması

Mevcut kayıt alanları korunur. Konuşmalar için şu alanlar kullanılabilir:

- `src`: Sitenin köküne göre ses dosyası yolu.
- `file`: Dosya adı.
- `title`: Arşivde görünecek başlık.
- `country`: `turkish` veya `german`.
- `category`: `Devlet Konuşmaları`.
- `subcategory`: `Ulusa sesleniş`, `Meclis konuşması`, `Basın açıklaması` gibi alt tür.
- `archive_type`: `state`.
- `date`: Konuşmanın tarihini YYYY-AA-GG biçiminde yaz.
- `recording_date`: Kayıt tarihi; konuşma tarihiyle aynı değilse kullan.
- `speaker`: Konuşmacının adı.
- `office`: Konuşma sırasındaki makamı.
- `location`: Konuşmanın yapıldığı yer.
- `archive_id`: Örneğin `TDA-1985-001` veya `ADA-1985-001`.
- `production_label`: Sentetik canlandırmalarda `YAPAY ZEKÂ İLE CANLANDIRMA`; gerçek ve lisanslı kayıtlarda uygun kaynak notu.
- `description`: Kısa bağlam açıklaması.
- `transcript`: Konuşmanın tam metni; oynatıcıda açılabilir.
- `type`: `audio/mpeg`.
- `order`: Arşiv sıralaması.

## Örnek kayıt

```json
{
  "src": "Sesler/Devlet Konuşmaları/Türk/1985-03-12-ornek-konusma.mp3",
  "file": "1985-03-12-ornek-konusma.mp3",
  "title": "Örnek Ulusa Sesleniş",
  "country": "turkish",
  "category": "Devlet Konuşmaları",
  "subcategory": "Ulusa sesleniş",
  "archive_type": "state",
  "date": "1985-03-12",
  "speaker": "Konuşmacı adı",
  "office": "Devlet makamı",
  "location": "Ankara",
  "archive_id": "TDA-1985-001",
  "production_label": "YAPAY ZEKÂ İLE CANLANDIRMA",
  "description": "Konuşmanın tarihsel ve anlatısal bağlamı.",
  "transcript": "Konuşma metni buraya yazılır.",
  "type": "audio/mpeg",
  "order": 10
}
```

## Yayın kontrolü

- Dosya yolu ve dosya adı birebir eşleşmeli.
- Türkçe karakter ve boşluk kullanımı tutarlı olmalı.
- Konuşma metni ses kaydıyla aynı olmalı.
- Gerçek kayıtların kullanım izni/lisansı kontrol edilmeli.
- Yapay zekâ üretimi veya canlandırması olan kayıtlar dinleyiciden saklanmamalı; açıkça etiketlenmeli.
