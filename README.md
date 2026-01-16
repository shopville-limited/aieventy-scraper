# AI Eventy Newsletter Automatizace

Automatický systém pro odesílání týdenních newsletterů s přehledem AI akcí z webu aieventy.cz pomocí **n8n** a **GitHub Actions**.

## 📋 Jak to funguje

```
┌─────────────────────────────────────────────────────────────────┐
│                    GITHUB ACTIONS                               │
│  (každé pondělí v 6:00)                                        │
│                                                                 │
│  1. Spustí Puppeteer scraper                                   │
│  2. Stáhne akce z aieventy.cz                                  │
│  3. Uloží do data/events.json                                  │
│  4. Zavolá n8n webhook                                         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                         N8N                                     │
│                                                                 │
│  1. Načte events.json z GitHub                                 │
│  2. Vybere 6 nejbližších akcí                                  │
│  3. Vygeneruje HTML email                                      │
│  4. Vytvoří kampaň v Ecomailu                                  │
│  5. Odešle newsletter                                          │
└─────────────────────────────────────────────────────────────────┘
```

## 🚀 Instalace

### 1. Vytvořte GitHub repository

```bash
# Naklonujte tento adresář do nového GitHub repa
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/VAS_USERNAME/aieventy-scraper.git
git push -u origin main
```

### 2. Nastavte GitHub Secrets

V repozitáři přejděte do **Settings → Secrets and variables → Actions** a přidejte:

| Secret | Hodnota |
|--------|---------|
| `N8N_WEBHOOK_URL` | URL vašeho n8n webhooku (získáte v kroku 4) |

### 3. Získejte Ecomail API klíč

1. Přihlaste se do [Ecomailu](https://app.ecomail.cz/)
2. Přejděte do **Nastavení → Integrace → API**
3. Zkopírujte váš API klíč

### 4. Nastavte n8n

#### 4.1 Vytvořte Ecomail credentials

1. V n8n přejděte do **Settings → Credentials**
2. Klikněte **Add Credential**
3. Vyberte **Header Auth**
4. Nastavte:
   - **Name**: `Ecomail API`
   - **Header Name**: `key`
   - **Header Value**: `váš_ecomail_api_klíč`

#### 4.2 Importujte workflow

1. V n8n klikněte na **+ Create New Workflow**
2. Klikněte na **⋮** (menu) → **Import from File**
3. Nahrajte soubor `n8n/workflow-aieventy-newsletter.json`

#### 4.3 Upravte workflow

Po importu upravte:

1. **Node "Načti eventy z GitHub"**
   - Změňte URL na vaše GitHub repo:
   ```
   https://raw.githubusercontent.com/VAS_USERNAME/aieventy-scraper/main/data/events.json
   ```

2. **Node "Vytvoř kampaň v Ecomailu"**
   - V JSON body upravte:
     - `from_email` - vaše odesílací adresa
     - `reply_to` - email pro odpovědi
     - `list_id` - ID vašeho seznamu kontaktů v Ecomailu

3. **Oba HTTP Request nody pro Ecomail**
   - Vyberte vaše Ecomail credentials

#### 4.4 Zkopírujte webhook URL

1. Klikněte na node **"Webhook (z GitHub Actions)"**
2. Zkopírujte **Webhook URL** (Production)
3. Vložte ji do GitHub Secrets jako `N8N_WEBHOOK_URL`

### 5. Upravte scraper (volitelné)

Soubor `scraper/scrape.js` obsahuje selektory pro extrakci dat. Pokud se struktura webu aieventy.cz liší, upravte selektory v sekci `page.evaluate()`.

## 📧 Struktura emailu

Newsletter obsahuje:
- **Hlavička** s logem AI Eventy
- **6 nejbližších akcí** s:
  - Název (s odkazem)
  - Datum
  - Místo konání
  - Cena
  - Krátký popis
  - Obrázek (pokud je k dispozici)
- **CTA tlačítko** "Zobrazit všechny akce"
- **Patička** s odkazem na odhlášení

## 🧪 Testování

### Test scraperu lokálně

```bash
cd scraper
npm install
npm run scrape
```

Výstup bude v `data/events.json`.

### Test n8n workflow

1. V n8n aktivujte workflow
2. Klikněte na **"Test Workflow"**
3. Nebo ručně spusťte GitHub Action:
   - V repo přejděte na **Actions → Scrape AI Events → Run workflow**

## 📁 Struktura projektu

```
aieventy-scraper/
├── .github/
│   └── workflows/
│       └── scrape-events.yml    # GitHub Actions workflow
├── data/
│   └── events.json              # Výstup scraperu (aktualizuje se automaticky)
├── n8n/
│   └── workflow-aieventy-newsletter.json  # n8n workflow k importu
├── scraper/
│   ├── package.json
│   └── scrape.js                # Puppeteer scraper
└── README.md
```

## ⚠️ Důležité poznámky

1. **Ecomail list_id**: Musíte mít vytvořený seznam kontaktů v Ecomailu. ID najdete v URL při prohlížení seznamu.

2. **Odesílací doména**: Pro odesílání z vlastní domény musíte mít v Ecomailu ověřenou doménu (SPF, DKIM).

3. **GitHub Actions minutes**: Free tier má 2000 minut/měsíc. Tento workflow spotřebuje ~2-3 minuty týdně.

4. **n8n self-hosted**: Ujistěte se, že váš n8n server běží a je dostupný z internetu pro webhook.

## 🔧 Řešení problémů

### Scraper nenajde eventy

Struktura webu se mohla změnit. Otevřete aieventy.cz v DevTools a upravte selektory v `scrape.js`.

### Ecomail vrací chybu

- Ověřte, že API klíč je správný
- Zkontrolujte, že `list_id` existuje
- Ověřte odesílací doménu

### Webhook nefunguje

- Zkontrolujte, že n8n workflow je aktivní
- Ověřte, že webhook URL je správná (Production, ne Test)

## 📝 Licence

MIT - volně použijte a upravte pro své potřeby.
