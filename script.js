// --- COIN LİSTESİ VE COINGECKO ID'LERİ (PUMP EKLENDİ) ---
const coinIdMap = {
    // Liste güncellendi: MATIC yerine PUMP (Örneğin, PUMP'ın en popüler ID'si kullanıldı)
    'bitcoin': { symbol: 'BTC', name: 'Bitcoin' }, 
    'ethereum': { symbol: 'ETH', name: 'Ethereum' },
    'ripple': { symbol: 'XRP', name: 'XRP' }, 
    'solana': { symbol: 'SOL', name: 'Solana' },
    'binancecoin': { symbol: 'BNB', name: 'BNB' }, 
    'dogecoin': { symbol: 'DOGE', name: 'Dogecoin' },
    'cardano': { symbol: 'ADA', name: 'Cardano' }, 
    'chainlink': { symbol: 'LINK', name: 'Chainlink' },
    'pump': { symbol: 'PUMP', name: 'PUMP Token' }, // Yeni favori coin eklendi
    'arbitrum': { symbol: 'ARB', name: 'Arbitrum' }, 
    'the-open-network': { symbol: 'TON', name: 'The Open Network' }
}; 

const coinIds = Object.keys(coinIdMap).join(',');
const API_URL = `https://api.coingecko.com/api/v3/simple/price?ids=${coinIds}&vs_currencies=usd&include_24hr_change=true`;

// --- GLOBAL DEĞİŞKENLER ---
let currentPrices = {}; // Fiyatları tutmak için

// --- YARDIMCI FONKSİYONLAR ---

// Tarih ve Saati güncelleme
function updateDateTime() {
    const now = new Date();
    const dateText = now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const timeText = now.toLocaleTimeString('tr-TR');
    document.getElementById('current-time').textContent = `${dateText} ${timeText}`;
}

// Fiyat değişim animasyonu ve ok simgesi ekleme
function animateAndSetPrice(element, newPrice, formattedPrice, precision, changeElement) {
    const oldPriceText = element.textContent.replace(/[^0-9.-]+/g, "");
    const oldPrice = parseFloat(oldPriceText);

    element.textContent = formattedPrice;

    if (!isNaN(oldPrice) && oldPrice !== newPrice) {
        element.classList.remove('price-up', 'price-down');
        
        const newPriceClean = newPrice.toFixed(precision);
        const oldPriceClean = oldPrice.toFixed(precision);

        if (newPriceClean !== oldPriceClean) {
            
            let changeText = changeElement.textContent.replace(/▲|▼/g, '').trim();
            let arrowHtml = '';

            if (newPrice > oldPrice) {
                element.classList.add('price-up');
                arrowHtml = '<span class="arrow positive">▲</span> ';
            } else if (newPrice < oldPrice) {
                element.classList.add('price-down');
                arrowHtml = '<span class="arrow negative">▼</span> ';
            }
            
            changeElement.innerHTML = arrowHtml + changeText; 

            setTimeout(() => {
                element.classList.remove('price-up', 'price-down');
            }, 500);
        }
    }
}

// Yüzdelik değişimi güncelleme
function setChange(element, formattedChange, change24h) {
    const currentArrow = element.querySelector('.arrow');
    const arrowHtml = currentArrow ? currentArrow.outerHTML + ' ' : '';
    
    element.textContent = formattedChange + '%'; 
    element.innerHTML = arrowHtml + element.textContent;

    element.classList.remove('positive', 'negative');
    if (change24h >= 0) {
        element.classList.add('positive');
    } else {
        element.classList.add('negative');
    }
}

// Dinamik HTML Kartı Oluşturma
function createCoinCard(id, symbol, name) {
    return `
        <div class="coin-card small-card" id="${id}">
            <h2>${name} (${symbol})</h2>
            <div class="price-section">
                <span class="grid-price" id="${symbol}-price">Yükleniyor...</span>
                <span class="grid-change" id="${symbol}-change">...</span>
            </div>
        </div>
    `;
}

// --- ANA VERİ ÇEKME FONKSİYONU ---
async function getCryptoPrices() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`HTTP Hata: ${response.status} - API bağlantı sorunu.`);
        }
        const data = await response.json();
        currentPrices = data;

        const allCoinIds = Object.keys(coinIdMap);
        const gridContainer = document.getElementById('crypto-grid-container');
        
        // Kartları sadece bir kere oluştur (İlk yüklemede)
        if(gridContainer.children.length === 0) {
            let cardsHtml = '';
            // BTC haricindeki coinleri oluştur
            allCoinIds.filter(id => id !== 'bitcoin').forEach((id) => {
                 const symbol = coinIdMap[id].symbol;
                 const name = coinIdMap[id].name;
                 cardsHtml += createCoinCard(id, symbol, name);
            });

            gridContainer.innerHTML = cardsHtml;
        }
        
        // Fiyatları Güncelleme
        allCoinIds.forEach(id => {
            const coinData = data[id];
            const symbol = coinIdMap[id].symbol;
            
            const isBTC = id === 'bitcoin';
            const priceId = isBTC ? 'BTC-price' : `${symbol}-price`;
            const changeId = isBTC ? 'BTC-change' : `${symbol}-change`;

            const priceElement = document.getElementById(priceId);
            const changeElement = document.getElementById(changeId);
            
            if (!priceElement || !changeElement) return;

            if (!coinData || !coinData.usd) {
                 priceElement.textContent = 'YOK';
                 changeElement.textContent = 'N/A';
                 return;
            }

            const usdPrice = coinData.usd;
            const change24h = coinData.usd_24h_change;
            
            // Dinamik Hassasiyet
            const maxDigits = usdPrice < 10 ? 4 : (usdPrice < 100 ? 3 : 2); 
            const dynamicFormatter = new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 2,
                maximumFractionDigits: maxDigits 
            });

            const formattedPrice = dynamicFormatter.format(usdPrice);
            const formattedChange = change24h ? change24h.toFixed(2) : 'N/A';
            
            animateAndSetPrice(priceElement, usdPrice, formattedPrice, maxDigits, changeElement); 
            setChange(changeElement, formattedChange, change24h);
        });

    } catch (error) {
        console.error('Kritik Hata:', error);
        document.getElementById('current-time').textContent = 'API Bağlantı Hatası. Tekrar deneniyor...';
        document.querySelectorAll('.grid-price, .main-price').forEach(el => el.textContent = 'API HATASI');
    }
}

// --- BAŞLANGIÇ VE DÖNGÜLER ---
updateDateTime();
setInterval(updateDateTime, 1000); 

getCryptoPrices();
setInterval(getCryptoPrices, 10000);