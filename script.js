const surahListEl = document.getElementById('surah-list');
const homeView = document.getElementById('home-view');
const readerView = document.getElementById('reader-view');
const ayahListEl = document.getElementById('ayah-list');
const surahSearch = document.getElementById('surah-search');
const audioPlayer = document.getElementById('audio-player');
const mainAudio = document.getElementById('main-audio');
const playBtn = document.getElementById('play-btn');
const backBtn = document.getElementById('back-btn');
const closePlayerBtn = document.getElementById('close-player-btn');
const reciterSelect = document.getElementById('reciter-select');
const prayerEl = document.getElementById('prayer-times');

const PRAYER_NAMES = {
    Fajr: 'بەیانی',
    Sunrise: 'هەڵهاتنی خۆر',
    Dhuhr: 'نیوەڕۆ',
    Asr: 'عەسر',
    Maghrib: 'ئێوارە',
    Isha: 'خەوتنان'
};

async function loadPrayerTimes() {
    try {
        const res = await fetch(
            'https://api.aladhan.com/v1/timingsByCity?city=Baghdad&country=Iraq&method=3'
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { data } = await res.json();
        renderPrayerTimes(data.timings);
    } catch (error) {
        console.error('Error loading prayer times:', error);
        prayerEl.style.display = 'none';
    }
}

function renderPrayerTimes(timings) {
    prayerEl.innerHTML = Object.entries(PRAYER_NAMES)
        .map(([key, label]) => {
            // API وەک "05:12 (+03)" دەینێرێت، تەنها کاتەکەمان دەوێت
            const time = timings[key].split(' ')[0];
            return `
                <div class="prayer-item">
                    <span>${label}</span>
                    <strong>${time}</strong>
                </div>`;
        })
        .join('');
}
let allSurahs = [];
let currentSurahId = null;
let currentReciter = 'ar.alafasy';

// Initialize App
async function init() {
    await fetchSurahs();
    setupEventListeners();
}

async function fetchSurahs() {
    try {
        const response = await fetch('https://api.alquran.cloud/v1/surah');
        const data = await response.json();
        allSurahs = data.data;
        renderSurahs(allSurahs);
    } catch (error) {
        console.error('Error fetching surahs:', error);
        surahListEl.innerHTML = '<p style="color: red;">هەڵەیەک ڕوویدا لە کاتی بارکردنی زانیارییەکان. تکایە پەیوەندی ئینتەرنێتەکەت بپشکنە.</p>';
    }
}

function renderSurahs(surahs) {
    surahListEl.innerHTML = '';
    surahs.forEach(surah => {
        const card = document.createElement('div');
        card.className = 'surah-card glass';
        card.addEventListener('click', () => loadSurah(surah.number));
        
        card.innerHTML = `
            <div class="surah-info-top">
                <div class="surah-number"><span>${surah.number}</span></div>
                <div class="surah-arabic">${surah.name}</div>
            </div>
            <div class="surah-name-ku">${surah.englishName}</div>
            <div class="surah-stats">
                <span>${surah.numberOfAyahs} ئایەت</span>
                <span>${surah.revelationType === 'Meccan' ? 'مەککی' : 'مەدەنی'}</span>
            </div>
        `;
        surahListEl.appendChild(card);
    });
}

function setupEventListeners() {
    // Search
    surahSearch.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allSurahs.filter(s => 
            s.name.includes(term) || 
            s.englishName.toLowerCase().includes(term) || 
            s.number.toString() === term
        );
        renderSurahs(filtered);
    });

    // Navigation
    backBtn.addEventListener('click', showHome);

    // Audio Controls
    playBtn.addEventListener('click', toggleAudio);
    closePlayerBtn.addEventListener('click', closePlayer);

    // Reciter change
    reciterSelect.addEventListener('change', (e) => {
        currentReciter = e.target.value;
    });
}

async function loadSurah(id) {
    currentSurahId = id;
    homeView.style.display = 'none';
    readerView.style.display = 'block';
    ayahListEl.innerHTML = '<div class="loading">بار دەکرێت...</div>';
    window.scrollTo(0, 0);

    try {
        const [arabicRes, kurdishRes] = await Promise.all([
            fetch(`https://api.alquran.cloud/v1/surah/${id}/quran-uthmani`),
            fetch(`https://api.alquran.cloud/v1/surah/${id}/ku.asan`)
        ]);

        const arabicData = await arabicRes.json();
        const kurdishData = await kurdishRes.json();

        const surah = arabicData.data;
        const kurdishAyahs = kurdishData.data.ayahs;

        document.getElementById('current-surah-name').textContent = surah.name;
        document.getElementById('current-surah-info').textContent = `${surah.englishName} | ${surah.numberOfAyahs} ئایەت`;
        
        if (id === 1 || id === 9) {
            document.getElementById('bismillah').style.display = 'none';
        } else {
            document.getElementById('bismillah').style.display = 'block';
        }

        renderAyahs(surah.ayahs, kurdishAyahs);
    } catch (error) {
        console.error('Error loading surah:', error);
        ayahListEl.innerHTML = '<p style="color: red;">هەڵەیەک ڕوویدا لە بارکردنی سوورەتەکە.</p>';
    }
}

function renderAyahs(arabicAyahs, kurdishAyahs) {
    ayahListEl.innerHTML = '';
    arabicAyahs.forEach((ayah, index) => {
        const item = document.createElement('div');
        item.className = 'ayah-item';
        
        let text = ayah.text;
        if (currentSurahId !== 1 && index === 0 && text.startsWith('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')) {
            text = text.replace('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', '');
        }

        item.innerHTML = `
            <div class="ayah-arabic">${text} <span class="surah-number" style="display:inline-flex; transform: rotate(0); margin-right:10px;"><span>${ayah.numberInSurah}</span></span></div>
            <div class="ayah-kurdish">${kurdishAyahs[index].text}</div>
            <div class="ayah-actions">
                <button class="action-btn play-ayah-btn" data-ayah-id="${ayah.number}" data-ayah-index="${ayah.numberInSurah}">
                    <i class="fas fa-play-circle"></i> گوێگرتن
                </button>
            </div>
        `;
        
        // Add event listener to the play button
        item.querySelector('.play-ayah-btn').addEventListener('click', (e) => {
            const btn = e.currentTarget;
            playAyahAudio(btn.dataset.ayahId, btn.dataset.ayahIndex);
        });

        ayahListEl.appendChild(item);
    });
}

function showHome() {
    homeView.style.display = 'block';
    readerView.style.display = 'none';
    closePlayer();
}

async function playAyahAudio(ayahId, ayahInSurah) {
    audioPlayer.style.display = 'flex';
    document.getElementById('player-surah-name').textContent = document.getElementById('current-surah-name').textContent;
    document.getElementById('player-ayah-info').textContent = `ئایەتی ${ayahInSurah}`;
    
    // Use the selected reciter
    mainAudio.src = `https://cdn.islamic.network/quran/audio/128/${currentReciter}/${ayahId}.mp3`;
    mainAudio.play();
    playBtn.innerHTML = '<i class="fas fa-pause"></i>';
}

function toggleAudio() {
    if (mainAudio.paused) {
        mainAudio.play();
        playBtn.innerHTML = '<i class="fas fa-pause"></i>';
    } else {
        mainAudio.pause();
        playBtn.innerHTML = '<i class="fas fa-play"></i>';
    }
}

function closePlayer() {
    mainAudio.pause();
    audioPlayer.style.display = 'none';
}

init();
