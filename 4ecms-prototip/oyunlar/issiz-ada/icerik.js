/*
 * İÇERİK VERİSİ: adalar, bölgeler, kayalar/çalı kümeleri, yenilenme kuralları,
 * deniz haritası ve keşif hikâyeleri. index.html'deki ana koddan ÖNCE yüklenir.
 *
 * Yeni ada eklemek: "adalar" listesinin SONUNA bir tanım ekle. id, listedeki
 * sırayla aynı olmalı; eski adaların sırası ve id'si değiştirilmez (kayıt uyumu).
 * Haritası, iskelesi, kümeleri, canlıları ve deniz konumu buradan okunur.
 */
const ICERIK = {
  // Deniz haritası: adalar "olcek" oranında küçültülüp "deniz" konumuna çizilir
  deniz: { w: 2800, h: 2000, olcek: 0.14, azamiHiz: 165, hizliHiz: 235, ivme: 150, donus: 2.6 },

  // Kaynak yenilenmesi. sure: oyun dakikası [en az, en çok] (1 gün = 1440 = 12 gerçek dakika)
  // İsteğe bağlı: azami (bölgede aynı anda en çok kaç tane), aralik (yeni yerde en az boşluk, piksel)
  // Bölgeye özel: bolge.yenilenme = { tür: {...} }, bolge.dogma = { tür: [[x1,y1,x2,y2], ...] }
  yenilenme: {
    pickup: { sure: [80, 150] },
    mushroom_world: { sure: [240, 420] },
    berry_bush: { sure: [110, 180], yerinde: true },
    tree_vine: { sure: [130, 200], yerinde: true },
    tree_wood: { sure: [1440, 2160] },
    rock_stone: { sure: [960, 1440] },
    rock_copper: { sure: [2160, 2880] },
    rock_iron: { sure: [2160, 2880] },
    rock_sulfur: { sure: [2160, 2880] },
    rock_obsidian: { sure: [2160, 2880] },
    rock_titanium: { sure: [2160, 2880] },
    rock_quartz: { sure: [2160, 2880] },
    rock_uranium: { sure: [2160, 2880] },
    kume: { sure: [1440, 2400] }   // doğal kümelerdeki kaya ve çalılar
  },
  // Uygun yer bulunamazsa bu kadar oyun dakikası sonra yeniden denenir
  yenidenDeneme: 60,

  adalar: [
    {
      id: 0, name: 'Kazazede Ana Adası', shortName: '1. ANA ADA', grass: '#6AB04C', sand: '#E3B778', water: '#1D6FA5', weather: 'clear',
      desc: 'Kamp alanı, ormanlar, dere geçidi ve yer altı mağarası.',
      shape: [[220,860],[340,610],[520,400],[790,280],[1120,300],[1370,390],[1580,290],[1880,330],[2150,270],[2460,390],[2760,560],[2940,820],[3010,1120],[2940,1430],[2990,1710],[2780,1920],[2450,2000],[2200,1940],[1900,2070],[1570,1970],[1280,2050],[990,1930],[720,1990],[470,1850],[290,1610],[190,1320],[170,1080]],
      iskele: { x: 2780, y: 1220, yon: [1, 0] },
      deniz: { x: 620, y: 1080 },
      // Üzerine kaya/çalı konmayan açıklıklar [x, y, yarıçap]
      acik: [[560, 1080, 190], [640, 360, 110], [640, 290, 150], [1788, 790, 100], [2780, 1220, 180], [628, 640, 90], [652, 465, 90], [640, 785, 100], [2250, 790, 100]],
      // Zorunlu patikalar [x1, y1, x2, y2, yarı genişlik]
      yollar: [[599, 800, 599, 1670, 60], [575, 1219, 2790, 1219, 72], [640, 372, 640, 830, 60], [599, 1560, 1320, 1560, 55],
        [2250, 830, 2250, 1219, 60], [1620, 1650, 1960, 1650, 60], [1600, 1430, 1960, 1430, 60]],
      bolgeler: [
        { id: 'kamp', ad: 'Batı Kumsalı & Kamp Alanı', alan: [260, 840, 920, 1930], kumeler: [
          { adet: 3, boyut: [3, 5], turler: { boulder: 2, rock_heap: 2, pebble_pile: 3 } },
          { adet: 3, boyut: [3, 5], turler: { bush_block: 4, branches: 2 } }] },
        { id: 'orman', ad: 'Orta Sık Orman & Madenler', alan: [990, 840, 1720, 1940], kumeler: [
          { adet: 5, boyut: [3, 6], turler: { bush_block: 5, branches: 2, boulder: 1 } },
          { adet: 3, boyut: [3, 5], turler: { boulder: 2, rock_heap: 2, big_rock: 1, pebble_pile: 2 } }] },
        { id: 'dogu', ad: 'Doğu Enkaz Kıyısı & İskele', alan: [1880, 840, 2900, 1920], kumeler: [
          { adet: 6, boyut: [3, 6], turler: { boulder: 3, rock_heap: 2, big_rock: 1, pebble_pile: 2 } },
          { adet: 4, boyut: [3, 5], turler: { bush_block: 4, branches: 2 } }] },
        { id: 'kuzey', ad: 'Kuzey Kayalıkları & Mağara Önü', alan: [330, 320, 1720, 760], kumeler: [
          { adet: 4, boyut: [3, 5], turler: { boulder: 3, rock_heap: 2, pebble_pile: 2 } }] },
        { id: 'kuzeydogu', ad: 'Kuzeydoğu Yamacı', alan: [1860, 330, 2760, 760], kumeler: [
          { adet: 4, boyut: [3, 6], turler: { boulder: 3, rock_heap: 2, big_rock: 1 } },
          { adet: 2, boyut: [3, 4], turler: { bush_block: 3, branches: 1 } }] }
      ]
    },
    {
      id: 1, name: 'Sülfür Kayalıkları', shortName: '2. SÜLFÜR ADASI', grass: '#848C48', sand: '#C29B61', water: '#164E63', weather: 'clear',
      desc: 'Sülfür, Obsidyen elementleri ve 1. Enkaz Parçası.',
      shape: [[340,880],[450,620],[690,430],[930,360],[1200,410],[1480,330],[1780,470],[2050,620],[2240,900],[2300,1200],[2180,1510],[1940,1760],[1620,1880],[1320,1810],[1030,1920],[760,1760],[530,1580],[390,1300],[280,1070]],
      iskele: { x: 340, y: 1075, yon: [-1, 0] },
      deniz: { x: 1330, y: 560 },
      acik: [[340, 1075, 200], [1620, 1120, 110]],
      yollar: [[340, 1075, 1620, 1100, 65]],
      bolgeler: [
        { id: 'sulfur', ad: 'Sülfür Kayalıkları', alan: [480, 480, 2150, 1760], kumeler: [
          { adet: 9, boyut: [3, 6], turler: { boulder: 3, rock_heap: 3, big_rock: 1, pebble_pile: 2 } }] }
      ]
    },
    {
      id: 2, name: 'Sisli Enkaz Adası', shortName: '3. ENKAZ ADASI', grass: '#4D7C5B', sand: '#94A3B8', water: '#0F172A', weather: 'rain',
      desc: 'Titanyum, Kuvars ve dedektörle bulunan 2. Enkaz Parçası.',
      shape: [[260,920],[440,660],[700,500],[930,310],[1240,390],[1460,290],[1770,400],[2070,360],[2330,530],[2580,690],[2750,970],[2680,1280],[2820,1560],[2560,1830],[2260,1900],[1960,1810],[1670,1940],[1380,1810],[1110,1950],[820,1840],[560,1660],[380,1400],[240,1150]],
      iskele: { x: 305, y: 1130, yon: [-1, 0] },
      deniz: { x: 2160, y: 1140 },
      acik: [[305, 1130, 200], [1680, 1140, 110]],
      yollar: [[305, 1130, 1680, 1140, 65]],
      bolgeler: [
        { id: 'enkaz', ad: 'Sisli Enkaz Adası', alan: [480, 480, 2560, 1780], kumeler: [
          { adet: 7, boyut: [3, 6], turler: { bush_block: 4, branches: 2, boulder: 1 } },
          { adet: 5, boyut: [3, 5], turler: { boulder: 3, rock_heap: 2, pebble_pile: 2 } }] }
      ]
    },
    {
      id: 3, name: 'Buzul Resifi Adası', shortName: '4. BUZUL RESİFİ', grass: '#CBD5E1', sand: '#94A3B8', water: '#0C4A6E', weather: 'snow', cold: true,
      desc: 'Radyant İzotop elementi, sert soğuk ve 3. Enkaz Parçası.',
      shape: [[400,940],[540,680],[790,520],[1080,500],[1280,370],[1520,490],[1720,390],[1980,520],[2240,600],[2420,850],[2550,1110],[2460,1370],[2290,1580],[2070,1790],[1800,1850],[1570,1740],[1310,1870],[1060,1780],[810,1810],[620,1600],[460,1370],[340,1120]],
      iskele: { x: 400, y: 1115, yon: [-1, 0] },
      deniz: { x: 2280, y: 420 },
      acik: [[400, 1115, 200], [1640, 1060, 110]],
      yollar: [[400, 1115, 1640, 1080, 65]],
      bolgeler: [
        { id: 'buzul', ad: 'Buzul Resifi', alan: [560, 560, 2360, 1700], kumeler: [
          { adet: 9, boyut: [3, 6], turler: { boulder: 3, rock_heap: 2, big_rock: 1, pebble_pile: 2 } }] }
      ]
    },
    {
      id: 4, name: 'Mercan Koyu', shortName: '5. MERCAN KOYU', grass: '#5FA86B', sand: '#F2D7A6', water: '#0E7490', weather: 'clear',
      desc: 'Ilık bir koy: bol yiyecek, kuvars ve eski bir kampın izleri.',
      shape: [[520,760],[800,560],[1150,520],[1450,640],[1700,560],[2050,660],[2260,900],[2200,1180],[2340,1420],[2050,1640],[1700,1580],[1420,1720],[1050,1640],[740,1500],[560,1300],[420,1050]],
      iskele: { x: 500, y: 1050, yon: [-1, 0] },
      deniz: { x: 760, y: 1660 },
      palet: { ground: ['#4E9A5C', '#5BAA66', '#68B970', '#7AC87C'], crag: ['#B9895F', '#C79A6E', '#D4AA7F', '#E1BC91'] },
      acik: [[500, 1050, 200]],
      yollar: [[500, 1050, 1500, 1120, 65]],
      bolgeler: [
        { id: 'koy', ad: 'Mercan Koyu', alan: [640, 680, 2180, 1540], kumeler: [
          { adet: 5, boyut: [3, 5], turler: { bush_block: 4, branches: 2 } },
          { adet: 4, boyut: [3, 5], turler: { boulder: 2, rock_heap: 2, pebble_pile: 3 } }] }
      ],
      // [tür, x, y]  Kaynakların can, ödül ve yenilenme kuralları türüne göre atanır
      nesneler: [
        ['tree_wood', 860, 820], ['tree_wood', 1040, 900], ['tree_wood', 1760, 780], ['tree_wood', 1900, 1440], ['tree_wood', 900, 1420],
        ['tree_vine', 760, 960], ['tree_vine', 1580, 900], ['tree_vine', 1240, 1500],
        ['berry_bush', 780, 1180], ['berry_bush', 1120, 760], ['berry_bush', 1980, 1120], ['berry_bush', 1620, 1420],
        ['mushroom_world', 940, 1240], ['mushroom_world', 1360, 820], ['mushroom_world', 1820, 960],
        ['rock_stone', 1180, 1340], ['rock_stone', 1840, 1280], ['rock_quartz', 2060, 880], ['rock_copper', 1460, 1360],
        ['stick', 640, 960], ['stick', 700, 1140], ['stone', 660, 1220], ['stick', 1300, 1000]
      ],
      canlilar: [
        { kind: 'mob_crab', x: 1500, y: 1520, hp: 18 }, { kind: 'mob_crab', x: 2000, y: 1300, hp: 18 },
        { kind: 'mob_rabbit', x: 1250, y: 900, hp: 10 }
      ]
    },
    {
      id: 5, name: 'Eski Fener Adası', shortName: '6. FENER ADASI', grass: '#6F7F5A', sand: '#B7A383', water: '#15395B', weather: 'clear',
      desc: 'Eski keşif ekibinin sönmüş deniz feneri bu kayalık adada.',
      shape: [[760,820],[980,620],[1300,560],[1620,640],[1880,820],[1940,1100],[1820,1380],[1560,1520],[1240,1480],[960,1560],[780,1340],[660,1100]],
      iskele: { x: 725, y: 1100, yon: [-1, 0] },
      deniz: { x: 1560, y: 1560 },
      palet: { ground: ['#586848', '#637452', '#6E805C', '#7B8E67'], crag: ['#5B5348', '#696054', '#776D60', '#867B6D'] },
      kilit: { hikaye: 'eski_ekip', adim: 2, metin: 'Rotası bilinmiyor: Mercan Koyu’ndaki eski kampı incele.' },
      acik: [[725, 1100, 190], [1500, 1000, 130]],
      yollar: [[725, 1100, 1500, 1060, 65]],
      bolgeler: [
        { id: 'fener', ad: 'Eski Fener Adası', alan: [820, 680, 1840, 1440], kumeler: [
          { adet: 6, boyut: [3, 5], turler: { boulder: 3, rock_heap: 2, big_rock: 1, pebble_pile: 2 } }] }
      ],
      nesneler: [
        ['rock_iron', 1100, 760], ['rock_iron', 1740, 1180], ['rock_stone', 940, 1360], ['rock_stone', 1420, 1380],
        ['tree_wood', 900, 880], ['tree_wood', 1180, 1320], ['tree_wood', 1680, 820],
        ['berry_bush', 1260, 820], ['stick', 860, 1180], ['stick', 960, 1020], ['stone', 880, 1040]
      ],
      canlilar: [{ kind: 'mob_boar', x: 1300, y: 1220, hp: 36 }]
    }
  ],

  /*
   * Keşif hikâyeleri. Adımlar sırayla ilerler.
   * tur: 'incele' (işaretle etkileşim) | 'teslim' (gereken eşyalar harcanır)
   * isaret: haritaya konan nesne { ada, x, y, tur }
   */
  hikayeler: [
    {
      id: 'eski_ekip', baslik: 'Eski Keşif Ekibi',
      adimlar: [
        { baslik: 'İşaret Taşları', hedef: 'Ana adanın güney ormanındaki işaret taşını incele.', tur: 'incele',
          isaret: { ada: 0, x: 1520, y: 1760, tur: 'isaret_tasi', ad: 'İşaret Taşı' },
          metin: 'Taşa kazınmış oklar güneybatıyı gösteriyor: "Kampımız mercan koyunda." Tekneyle gidilebilecek bir yer.',
          odul: { berry: 3 }, xp: 30 },
        { baslik: 'Mercan Koyu Kampı', hedef: 'Mercan Koyu’ndaki terk edilmiş kampı bul ve incele.', tur: 'incele',
          isaret: { ada: 4, x: 1560, y: 1120, tur: 'eski_kamp', ad: 'Terk Edilmiş Kamp' },
          metin: 'Yırtık günlük: "Feneri onarmaya gidiyoruz. Işık yanarsa geçen gemiler adaları görür." Sayfanın arkasında Fener Adası’nın rotası çizili.',
          odul: { water_flask: 2 }, xp: 40 },
        { baslik: 'Feneri Yak', hedef: 'Eski Fener Adası’na git; 4 Kereste Odunu ve 1 Meşale Yakıtı ile feneri yak.', tur: 'teslim',
          isaret: { ada: 5, x: 1500, y: 1000, tur: 'deniz_feneri', ad: 'Sönmüş Deniz Feneri' },
          gerek: { wood: 4, torch_fuel: 1 },
          metin: 'Fener yeniden yandı! Işığı denizden görülüyor; telsiz sinyalini duyan gemi artık rotasını kolayca bulacak. Ekibin sandığından malzemeler çıktı.',
          odul: { iron_ingot: 2, quartz: 1, cooked_meat: 2 }, xp: 80 }
      ]
    }
  ]
};

/*
 * ADALARA EK İÇERİK
 * yuzey: ek kaynaklar [tür, x, y] • kalinti: [tür, x, y, metin] (tekrar tekrar okunur)
 * gomulu: toprak altındaki eşya [x, y, eşya, adet] (yalnızca dedektörle bulunur)
 * zehir: zehirli gaz alanı [x, y, yarıçap] • volkan: [x, y]
 * magara: giriş yeri, tohum, damarlar, canlı sayısı, gizli bölme ('surun' | 'merdiven' | 'bomba'),
 *         sandık ve mağaradaki yazılar. tohum adaya özgü mağara planını ve damar yerlerini belirler.
 */
(function () {
  const EK = [
    { // 0: Ana ada
      yuzey: [['moss_patch', 360, 1480], ['moss_patch', 1040, 1660], ['moss_patch', 1500, 1860], ['moss_patch', 2600, 1700], ['moss_patch', 900, 560],
        ['clay_pit', 1712, 1560], ['clay_pit', 1872, 1530], ['clay_pit', 1700, 1885], ['clay_pit', 1885, 975]],
      kalinti: [
        ['yikik_cadir', 400, 1660, 'Çökmüş bir çadır. Bezinde tuz lekeleri var; sahibi buraya fırtınadan sonra sığınmış.'],
        ['sonmus_ates', 470, 1700, 'Soğumuş bir ateş. Küllerin içinde yarım bir not: "Halat olmadan hiçbir alet ikinci güne çıkmıyor."'],
        ['eski_yazi', 1450, 1900, 'Ağaç kabuğuna kazınmış: "Güney ormanındaki taşlar yolu gösterir. Metal ses verir, toprağı dinle."'],
        ['iskelet', 2560, 1560, 'Bir denizcinin kalıntıları. Elindeki kâğıt: "Üç parça üç adaya dağıldı. Dedektör olmadan göremezsin."'],
        ['yikik_cadir', 2440, 1760, 'Devrilmiş bir gözcü çadırı. Direğe bir çentik takvimi kazınmış: kırk iki gün.']],
      gomulu: [[2350, 1650, 'iron_ingot', 2], [1250, 1750, 'rope', 3]],
      magara: { giris: [640, 360, 'agiz'], tohum: 0, gizli: 'surun',
        sandik: { ad: 'Kaşif Haritası', etki: 'harita', odul: { rope: 2 }, metin: 'Sürünerek girdiğin kovukta yağlı beze sarılı bir harita var. Gömülü enkaz yerleri işaretlenmiş: artık ada haritalarında görünecekler.' },
        yazilar: [
          [2, 5, 'sonmus_ates', 'Sönmüş bir kamp ateşi... Küllerin yanında bir not: "Üçüncü gece. Meşalemin ömrü azalıyor."'],
          [2, 7, 'eski_yazi', 'Duvara kazınmış gün çizgileri. On yedinci çizgide kesiliyor.'],
          [16, 5, 'iskelet', 'Eski bir kâşiften geriye kalanlar. Eli hâlâ güneydeki damarları gösteriyor.'],
          [8, 9, 'eski_yazi', 'Parçalanmış bir erzak sandığı. Kapağında başka bir geminin adı kazılı.']] } },
    { // 1: Sülfür
      yuzey: [['rock_sulfur', 842, 1420], ['rock_sulfur', 962, 1505], ['rock_sulfur', 905, 1352],
        ['rock_sulfur', 1395, 668], ['rock_sulfur', 1515, 735], ['rock_sulfur', 1405, 760],
        ['rock_sulfur', 1795, 1362], ['rock_sulfur', 1902, 1452], ['rock_sulfur', 1935, 1332], ['rock_sulfur', 1790, 1495],
        ['moss_patch', 700, 760]],
      zehir: [[900, 1430, 150], [1450, 710, 130], [1850, 1410, 165]],
      kalinti: [
        ['yikik_cadir', 640, 1440, 'Sararmış bir çadır. İçinde yosundan örülmüş yarım bir maske duruyor.'],
        ['sonmus_ates', 720, 1500, '"Sarı buhar ciğeri yakıyor. Yosunu halatla bağlayıp yüzüne ör." diye yazıyor taşın üstünde.'],
        ['eski_yazi', 1250, 1620, '"Sarı toz, kömür ve bir çömlek: buzun kapısı bununla açılır."'],
        ['iskelet', 1960, 900, 'Yanında erimiş bir fener. Cebindeki not: "Mağaranın dibindeki çıkıntıya merdivensiz inme."']],
      gomulu: [[1150, 1620, 'iron_ingot', 2]],
      magara: { giris: [1750, 770, 'agiz'], tohum: 4117, damarlar: { rock_sulfur: 5, rock_obsidian: 4 }, canli: 3, gizli: 'merdiven',
        sandik: { ad: 'Eski Anten', etki: 'anten', odul: { iron_ingot: 2 }, metin: 'Merdivenle indiğin oyukta ekibin telsiz anteni duruyor. Telsiz artık 1 Titanyum daha az istiyor.' },
        yazilar: [['eski_yazi', 'Duvarda kömürle: "Gaz aşağıda birikiyor. Damarlar sarının en yoğun olduğu yerde."'], ['iskelet', 'Kazmasının sapı sarmaşıkla bağlanmış, kopmuş. Yanında bir parça sağlam halat.']] } },
    { // 2: Enkaz (volkanik)
      yuzey: [['rock_obsidian', 1585, 660], ['rock_obsidian', 2110, 735], ['rock_obsidian', 2150, 600], ['moss_patch', 620, 760], ['moss_patch', 2300, 1650]],
      volkan: [1850, 620],
      kalinti: [
        ['yikik_cadir', 700, 1550, 'Rüzgârın parçaladığı bir çadır. Bir çocuk ayakkabısı kadar küçük bir tahta oyuncak kalmış.'],
        ['sonmus_ates', 780, 1590, 'Taşlarla çevrili ocak. Küllerde balık kılçıkları ve kırık bir çömlek parçası.'],
        ['harabe', 2420, 900, 'Siyah taştan örülmüş eski bir duvar. Gemicilerden çok önce burada yaşayanlar olmuş.'],
        ['harabe', 2220, 1740, 'Yarısı lavla kaplanmış bir ev temeli. Eşikte dalga ve dağ oymaları var.'],
        ['harabe', 1300, 1660, 'Devrilmiş sütunlar. Birinde dağın duman çıkardığı bir kabartma görülüyor.'],
        ['iskelet', 2500, 1220, 'Zırhı pas içinde bir iskelet. Parmak kemikleri dağı işaret ediyor.'],
        ['iskelet', 1000, 620, 'Sırt çantalı bir kâşif. Defterinde: "Titanyum dağın karnında."'],
        ['iskelet', 1760, 1620, 'Birbirine yaslanmış iki iskelet. Aralarında boş bir su testisi.'],
        ['eski_yazi', 2360, 960, 'Eski dille yazı, altına kâşifin notu: "Dağ uyurken içine gir. Çatlak duvar patlayınca yol açılıyor."'],
        ['eski_yazi', 1230, 1690, 'Taş tablet: güneş, tekne ve yanan bir kule. Fenerden çok önce de ışık yakılmış.']],
      gomulu: [[2000, 1450, 'obsidian', 3]],
      magara: { giris: [1850, 775, 'volkan'], tohum: 9023, damarlar: { rock_titanium: 5, rock_quartz: 4, rock_obsidian: 3 }, canli: 3, gizli: 'bomba',
        sandik: { ad: 'Frekans Defteri', etki: 'frekans', odul: { quartz: 1 }, metin: 'Patlayan duvarın ardında telsizcinin defteri var: doğru frekansla 1 Kuvars daha az yetiyor.' },
        yazilar: [['eski_yazi', 'Lav tünelinin duvarında avuç izleri. Kimisi çok eski, biri taze görünüyor.'], ['iskelet', 'Kuvars damarının dibinde bir iskelet. Notu: "Duvarın arkasından hava geliyor."'], ['sonmus_ates', 'Sıcak taşların yanında soğuk bir ocak. Ateşe gerek kalmamış.']] } },
    { // 3: Buzul
      yuzey: [['moss_patch', 1000, 720], ['moss_patch', 1900, 1600]],
      kalinti: [
        ['yikik_cadir', 800, 1520, 'Donmuş bir çadır. Pençe izleri bezi baştan başa yırtmış.'],
        ['iskelet', 2160, 900, 'Kar altından çıkan kemikler. Yanındaki mızrak kırık: "Ayıya tek başına yaklaşma."'],
        ['eski_yazi', 2010, 790, '"İzotop buzun ardında. Kapıyı ancak patlatmak açar. — Telsizci"']],
      gomulu: [[2200, 1500, 'iron_ingot', 3]],
      canlilar: [['mob_bear', 1500, 800], ['mob_bear', 2100, 1240], ['mob_bear', 1120, 1500]],
      magara: { giris: [1900, 720, 'buz'], tohum: 6631, damarlar: { rock_uranium: 5, rock_iron: 3 }, canli: 3, gizli: 'surun',
        sandik: { ad: 'Kutup Erzağı', etki: '', odul: { cooked_meat: 4, bomb: 1 }, metin: 'Buz kovuğunda ekibin sakladığı erzak ve kalan son patlayıcı duruyor.' },
        yazilar: [['eski_yazi', 'Buza kazınmış: "Meşaleyi söndürme. Soğuk uykuyu getirir."'], ['iskelet', 'Buzun içinde donmuş bir figür. Elinde parlayan yeşil taş.']] } },
    { // 4: Mercan Koyu
      yuzey: [['clay_pit', 1750, 1505], ['clay_pit', 1930, 1330], ['clay_pit', 2110, 1040], ['clay_pit', 1620, 1580], ['moss_patch', 1300, 660]],
      kalinti: [['eski_yazi', 900, 720, 'Kayaya boyanmış çömlek resimleri: "En iyi kil koyun doğusunda."']],
      gomulu: [[1000, 1300, 'rope', 4]],
      magara: { giris: [1940, 780, 'agiz'], tohum: 2718, damarlar: { rock_quartz: 4, rock_copper: 4 }, canli: 2, gizli: 'merdiven',
        sandik: { ad: 'Kamp Kasası', etki: '', odul: { iron_ingot: 3, arrow: 10 }, metin: 'Merdivenle çıktığın rafta kampın ortak kasası: külçeler ve bir sadak ok.' },
        yazilar: [['sonmus_ates', 'Mağara ağzına yakın bir ocak. Midye kabukları yığılmış.'], ['eski_yazi', 'Duvarda: "Fırtına gelince burada bekledik. Dört gün sürdü."']] } },
    { // 5: Fener Adası
      yuzey: [['moss_patch', 1620, 800]],
      kalinti: [['iskelet', 1660, 1300, 'Fener bekçisi olmalı. Anahtarlığında paslı bir anahtar ve ıslanmış bir mektup var.']],
      gomulu: [[1200, 1220, 'quartz', 2]],
      magara: { giris: [1100, 930, 'agiz'], tohum: 1597, damarlar: { rock_iron: 5, rock_copper: 3 }, canli: 2, gizli: 'bomba',
        sandik: { ad: 'Fener Kayıtları', etki: '', odul: { titanium: 2, uranium: 1 }, metin: 'Bekçinin gizli deposu: "Gemi bir gün gelirse bunlar telsiz için." Yanında küçük bir izotop kutusu.' },
        yazilar: [['eski_yazi', 'Bekçinin günlüğü: "Her gece feneri yaktım. Kimse görmediyse bile ben gördüm."']] } }
  ];

  ICERIK.adalar.forEach((ada, i) => {
    const ek = EK[i];
    if (!ek) return;
    Object.assign(ada, { kalinti: ek.kalinti || [], gomulu: ek.gomulu || [], zehir: ek.zehir || [], volkan: ek.volkan || null, magara: ek.magara });
    ada.nesneler = (ada.nesneler || []).concat(ek.yuzey || []);
    ada.canlilar = (ada.canlilar || []).concat((ek.canlilar || []).map(([kind, x, y]) => ({ kind, x, y, hp: 75, dmg: 2, hiz: 62, menzil: 180 })));
    // Kümeler bu noktaların üstüne kurulmaz
    ada.acik = (ada.acik || []).concat(
      ada.kalinti.map(k => [k[1], k[2], 70]), ada.gomulu.map(g => [g[0], g[1], 60]),
      [[ek.magara.giris[0], ek.magara.giris[1] + 30, 130]], ek.volkan ? [[ek.volkan[0], ek.volkan[1], 190]] : []);
    // Kayalıklar ve çalılar daha kalabalık: küme sayısı artırılır
    (ada.bolgeler || []).forEach(b => (b.kumeler || []).forEach(g => { g.adet = Math.round(g.adet * 1.6); }));
  });
  Object.assign(ICERIK.yenilenme, { moss_patch: { sure: [180, 300] }, clay_pit: { sure: [360, 600], yerinde: false } });
})();
