const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const CONFIG = {
  url: 'https://aieventy.cz/',
  timeout: 30000,
  outputPath: path.join(__dirname, '..', 'data', 'events.json')
};

async function scrapeEvents() {
  console.log('🚀 Spouštím scraper pro aieventy.cz...');
  
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    
    // Nastavení viewport a user-agent
    await page.setViewport({ width: 1920, height: 1080 });
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

    console.log('📡 Načítám stránku...');
    await page.goto(CONFIG.url, { 
      waitUntil: 'networkidle2',
      timeout: CONFIG.timeout 
    });

    // Počkáme na načtení eventů (upravte selektor podle skutečné struktury webu)
    await page.waitForSelector('[class*="event"], [class*="card"], article', { 
      timeout: 15000 
    }).catch(() => {
      console.log('⚠️ Standardní selektory nenalezeny, zkouším alternativní...');
    });

    // Extrahujeme eventy
    const events = await page.evaluate(() => {
      const eventElements = document.querySelectorAll(
        '[class*="event-card"], [class*="EventCard"], article, [data-event], .card'
      );
      
      const extractedEvents = [];
      
      eventElements.forEach((el, index) => {
        // Pokusíme se extrahovat různé formáty dat
        const titleEl = el.querySelector('h2, h3, h4, [class*="title"], [class*="name"]');
        const dateEl = el.querySelector('[class*="date"], time, [datetime]');
        const descEl = el.querySelector('p, [class*="desc"], [class*="summary"]');
        const linkEl = el.querySelector('a[href]');
        const imageEl = el.querySelector('img');
        const locationEl = el.querySelector('[class*="location"], [class*="place"], [class*="venue"]');
        const priceEl = el.querySelector('[class*="price"], [class*="cena"]');

        if (titleEl) {
          extractedEvents.push({
            id: index + 1,
            title: titleEl.textContent?.trim() || '',
            date: dateEl?.textContent?.trim() || dateEl?.getAttribute('datetime') || '',
            description: descEl?.textContent?.trim()?.substring(0, 200) || '',
            url: linkEl?.href || '',
            image: imageEl?.src || '',
            location: locationEl?.textContent?.trim() || '',
            price: priceEl?.textContent?.trim() || ''
          });
        }
      });

      return extractedEvents;
    });

    console.log(`✅ Nalezeno ${events.length} eventů`);

    // Seřadíme podle data (pokud je datum ve formátu, který lze parsovat)
    const sortedEvents = events
      .filter(e => e.title) // Odstraníme prázdné
      .sort((a, b) => {
        const dateA = parseDate(a.date);
        const dateB = parseDate(b.date);
        return dateA - dateB;
      });

    // Vytvoříme výstupní strukturu
    const output = {
      scraped_at: new Date().toISOString(),
      source_url: CONFIG.url,
      total_events: sortedEvents.length,
      events: sortedEvents
    };

    // Uložíme do souboru
    const outputDir = path.dirname(CONFIG.outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    fs.writeFileSync(CONFIG.outputPath, JSON.stringify(output, null, 2), 'utf8');
    console.log(`💾 Data uložena do ${CONFIG.outputPath}`);

    return output;

  } catch (error) {
    console.error('❌ Chyba při scrapování:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

// Pomocná funkce pro parsování českých dat
function parseDate(dateStr) {
  if (!dateStr) return new Date(9999, 11, 31);
  
  // Zkusíme různé formáty
  const formats = [
    // ISO format
    /(\d{4})-(\d{2})-(\d{2})/,
    // České formáty: 15. 1. 2025, 15.1.2025
    /(\d{1,2})\.?\s*(\d{1,2})\.?\s*(\d{4})/,
  ];

  for (const regex of formats) {
    const match = dateStr.match(regex);
    if (match) {
      if (regex === formats[0]) {
        return new Date(match[1], match[2] - 1, match[3]);
      } else {
        return new Date(match[3], match[2] - 1, match[1]);
      }
    }
  }
  
  return new Date(9999, 11, 31); // Neznámé datum na konec
}

// Spuštění
scrapeEvents()
  .then(data => {
    console.log('🎉 Scraping dokončen!');
    console.log(`   Celkem eventů: ${data.total_events}`);
  })
  .catch(error => {
    console.error('💥 Scraping selhal:', error);
    process.exit(1);
  });
