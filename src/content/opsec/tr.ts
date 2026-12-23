import type { OpSecContent } from './types';

/** Turkish, translated from the English guide. */
const TR: OpSecContent = {
    title: 'Günlük güvenlik',
    contentsLabel: 'Bu sayfada',
    disclaimerTitle: 'Sorumluluk reddi',
    disclaimer: [
        'Bu rehber, topluluk üyelerinin herkese açık kaynaklardan derlediği genel güvenlik bilgisidir. Projenin resmi görüşü değildir; hukuki, tıbbi, mali ya da başka bir profesyonel tavsiye de değildir.',
        'Buradaki her araç ya da yöntem başarısız olabilir, kurcalanmış olabilir ya da sizin durumunuza uymayabilir. Ona güvenmeden önce kendiniz kontrol edin, yerel yasalara uyun ve asla birine zarar vermek için kullanmayın.',
        'Fiziksel tehlike altındaysanız, takip ediliyor ya da tacize uğruyorsanız önce yerel polise, hukuki yardım kuruluşlarına ya da bir destek örgütüne başvurun.',
    ],
    intro: 'Burası kendimizi güvende hissedebileceğimiz bir topluluk olmalı. Ama güven tek bir kişiye ya da tek bir siteye inanmaktan gelmez; her birimizin kendini nasıl koruyacağını bilmesinden gelir. Bu rehber sizi korkutmak için değil, riski kapının dışında tutmanıza yardım etmek için var. Önce neyin korunmaya değer olduğuna karar verin, sonra gerçekten sürdürebileceğiniz basit alışkanlıklar edin.',
    basicHeading: 'Temeller: önce kendinizi koruyun',
    advancedHeading: 'İleri düzey: yüksek riskli durumlar ve acil müdahale',
    advancedNote:
        'Bu bölüm daha uç durumlar içindir: sistemli olarak hedef alınmak, takip edilmek, gerçek bir fiziksel tehdit ya da cihazınızın veya hesaplarınızın zaten ele geçirildiği şüphesi. Çoğu üyenin buna hiç ihtiyacı olmayabilir. Kendi durumunuza göre, yalnızca meşru öz savunma için kullanın ve asla yasa dışı bir şey yapmayın. Fiziksel güvenliğiniz tehdit altındaysa önce yerel kolluk kuvvetlerine, hukuki yardım kuruluşlarına ya da güvenilir bir profesyonel kuruluşa başvurun.',
    extendedHeading: 'Daha fazlası: matematik, anonimlik ağları, mutabakat ve yüksek tehdit ortamları',
    extendedNote:
        'Buradan sonrası isteğe bağlı arka plan okumasıdır. Formülleri öğrenmeniz gerekmez ve yukarıdaki kontrol listelerini kullanmak için hiçbiri şart değildir. Anonimliğin bir anahtar değil, bir dizi varsayım olduğunu, yani “neden”i açıklarlar. Matematik fikirleri gözünüzde canlandırmayı kolaylaştırmak için burada, bir kullanım kılavuzu olarak değil. Son birkaç bölüm yüksek tehdit ortamlarını ele alır; yalnızca ilkeleri, riskleri ve alternatifleri anlatır, uygulanabilir adımlar vermez. Çoğu okurun bunlara ihtiyacı olmayacak. İşinize yaramayanı atlayın, gerekirse sonra geri dönün.',
    sections: [
        {
            id: 'threat-model',
            title: 'Önce sorun: neyi, kimden koruyorsunuz?',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Güvenlik, en karmaşık araçları kurmak demek değildir. Üç soruyla başlar: hangi bilgi sızarsa size zarar verir, onu kim arayabilir ve buna ne kadar zaman ayırmaya hazırsınız.',
                },
                {
                    type: 'ul',
                    items: [
                        'Korunacaklar: gerçek kimliğiniz, eviniz ve hareketleriniz, okulunuz ya da işyeriniz, yakın ilişkileriniz, tıbbi ve ilaç bilgileriniz, paranız ve kamuya açılmasını istemediğiniz geçmişiniz.',
                        'Olası karşı taraflar: internette rastgele bir yabancı, reddedilmiş bir hayran, bir tanıdık, bir dolandırıcılık şebekesi, platform moderatörleri, hatta sistemli gözetim. Karşı taraf ne kadar güçlüyse o kadar çok ayrıma ihtiyacınız olur.',
                        'Sonuçlar: çevrimiçi taciz, takip, istemeden ifşa edilmek, işinizi kaybetmek ya da fiziksel tehlike. Sonuç ne kadar ağırsa önceden hazırlanmak o kadar değerlidir.',
                        'Sürdürülebilirlik: yıllarca sürdürebileceğiniz sıradan bir alışkanlık, üç gün sonra bıraktığınız aşırı bir düzenden iyidir.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: '“Mutlak güvenlik” peşinde koşmayın. Dünyada mutlak güvenli bir sistem yoktur; yalnızca riski kabul edilebilir bir düzeye indirmenin yolları vardır. Kendinizi öyle çok korumak ki yalnızlaşmak da bir başarısızlıktır.',
                },
            ],
        },
        {
            id: 'identity',
            title: 'Temel ilke: topluluk kimliğinizi gerçek kimliğinizden ayırın',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Bu rehberin en önemli kuralı budur. İki kimlik arasında doğrulanabilir bir bağ olmadığı sürece, ne kadar iyi ararsa arasın kimsenin sizi bulması çok zordur. Amaç kusursuz bir yalan uydurmak değil, gereksiz gerçek bilgilerin hiç ortaya çıkmamasını sağlamaktır.',
                },
                {
                    type: 'ul',
                    items: [
                        'Bu topluluk için ayrı bir takma ad, profil resmi ve tanıtım hazırlayın. QQ, WeChat, Weibo, oyun kimliğiniz, e-posta adresinizin ilk kısmı ya da her yerde kullandığınız kullanıcı adıyla örtüşmesin.',
                        'Gerçek adınızı, telefon numaranızı, okulunuzu, işyerinizi, ev adresinizi, tam konumunuzu, yüz fotoğraflarınızı, ses kayıtlarınızı, kimlik belgelerinizi ve tıbbi kayıtlarınızı gönderilerinizin, özel mesajlarınızın ve profilinizin dışında tutun.',
                        'Yaş, hobiler, bölge ve günlük düzen zararsız görünür ama aramayı daraltmanın çoğu zaman en hızlı yoludur. Boş bırakabiliyorsanız boş bırakın; bırakamıyorsanız belirsiz tutun.',
                        'Her platformda farklı bir kullanıcı adı kullanın. Aynı profil resmini, tanıtım yazısını ya da kayıt e-postasını bir yerden ötekine taşımayın.',
                        'Topluluk hesabınızla gerçek hayattaki hesaplarınızı asla aynı cihazda ya da aynı tarayıcıda açık tutmayın.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Basit bir test deneyin: bu toplulukta söylediğiniz ve paylaştığınız her şeyi yan yana koyun. Biri bunlardan okulunuzu, işyerinizi ya da evinizi çıkarabilir mi? Oraya giden tek bir iz bile varsa onu silin ya da değiştirin.',
                },
            ],
        },
        {
            id: 'accounts',
            title: 'Hesaplar, parolalar ve iki adımlı doğrulama',
            level: 'basic',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Her hesaba kendi uzun ve güçlü parolasını verin. Doğum günleri, telefon numaraları, klavye desenleri ve her yerde tekrar kullanılan tek bir parola sayılmaz.',
                        "Parolaları üretmek ve saklamak için bir parola yöneticisi kullanın; ana parolanın kendisini de güçlü bir parola cümlesiyle koruyun ve 2FA'yı açın. KeePassXC tamamen çevrimdışı kalabilir; Bitwarden daha pratiktir ama ana parolayı çok iyi koruyun.",
                        "Her hesabın sunduğu en güçlü oturum açma yöntemini açın. Geçiş anahtarı (passkey) veya donanım güvenlik anahtarı varsa, kimlik avına dayanıklı oldukları için öncelikle onları kullanın. Yoksa yalnızca SMS'e güvenmek yerine bir kimlik doğrulama uygulaması (Aegis, FreeOTP, Ente Auth) kullanın ve sayı eşleştirmeyi açın. Riskli hesaplarda en az iki güvenlik anahtarı kaydedin, birini çevrimdışı saklayın.",
                        "Önce e-posta hesabınızı koruyun, çünkü neredeyse bütün diğer hesapları sıfırlayabilir. Kurtarma kodlarını ve yedek doğrulama yöntemini çevrimdışı, ana cihazdan ayrı saklayın; kurtarma e-postasını ve telefon numarasını güncel tutun ve SMS'i tek kurtarma yöntemi yapmayın.",
                        'Oturum açılmış cihazları, etkin oturumları, bağlı uygulamaları, uygulama parolalarını ve OAuth izinlerini zaman zaman gözden geçirin. Tanımadığınız her şeyin oturumunu kapatın ve parolayı temiz bir cihazdan değiştirin.',
                        'Güvenlik sorularının cevaplarını, hatırlayabildiğiniz sürece uydurup parola yöneticinize kaydedebilirsiniz. Annenizin kızlık soyadını, doğduğunuz şehri ya da internette kolayca bulunan test cevaplarını kullanmayın.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'warning',
                    text: 'Gerçek yetkililer sizden asla özel mesajla ya da telefonla parola, doğrulama kodu, kurtarma kodu istemez veya bir oturum açmayı onaylamanızı istemez. Doğrulama kodu ya da bildirim onayı hesabın ta kendisidir; onu alan kişi sizin yerine oturum açabilir. Meşru bir destek temsilcisi sizden kodu yüksek sesle okumanızı ya da uzaktan erişim yazılımı kurmanızı istemez.',
                },
            ],
        },
        {
            id: 'photos',
            title: 'Fotoğraflar, ses ve meta veriler',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Telefon kamerası GPS koordinatlarını, çekim zamanını ve cihaz modelini sessizce dosyaya yazar. Ses ve video da biyometrik veridir. Tek bir fotoğraf ya da sesli mesaj, yerinizi sandığınızdan çok daha kesin gösterebilir.',
                },
                {
                    type: 'ul',
                    items: [
                        "Paylaşmadan önce EXIF'i temizleyin: bilgisayarda ExifTool ya da ImageOptim, telefonda galerideki “konumu kaldır” veya “meta verileri kaldır” seçeneğini kullanın.",
                        'Arka plana bakın: penceredeki simgesel yapılar, okul formaları, kapı tabelaları, kargo etiketleri, ders programları, iş kartları, tıbbi kayıtlar ve ilaç kutuları sizi ele verir.',
                        'Temizliği bir sosyal medya uygulamasına bırakmayın. Önemli görselleri kendiniz işleyin; gerekirse yeniden ekran görüntüsü alın ya da yeniden sıkıştırın.',
                        'Elinizden geldiğince sesten ve videodan kaçının. Sesiniz biyometrik bir tanımlayıcıdır; arka plandaki anonslar, durak adları, yerel ağızlar ve odanın yankısı çevrenizi ele verir.',
                        'Kimlik belgelerinin, tıbbi kayıtların, reçetelerin ya da tahlil sonuçlarının fotoğrafını çekip asla göndermeyin. Doğrulama istenirse ne için olduğunu ve en az bilginin yetip yetmeyeceğini sorun.',
                        'Paylaşmadan önce bir kez daha bakın: aynalar, yansımalar, dışarıdaki manzara, masadaki kargo etiketi.',
                    ],
                },
            ],
        },
        {
            id: 'messaging',
            title: 'Özel mesajlaşma: önce SimpleX, sonra Signal',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'WeChat, QQ, SMS, sıradan e-posta ve normal Telegram sohbetleri hassas içerik için uygun değildir. Okunabilir, saklanabilir, incelenebilir ya da tek bir hesap çalınmasıyla toptan sızabilirler.',
                },
                {
                    type: 'ul',
                    items: [
                        "İlk anonim temas için ya da toplulukta yeni tanıştığınız ve henüz güvenmediğiniz biri için SimpleX'i tercih edin. Telefon numarası ya da e-posta istemez, sabit bir kullanıcı kimliği yoktur, tek kullanımlık davet bağlantılarıyla bağlanır, mesajları uçtan uca şifreler ve çok az meta veri bırakır.",
                        'Zaten tanıdığınız ve uzun süreli, istikrarlı bir kanala ihtiyaç duyduğunuz kişiler için Signal iyi çalışır. Kayıt için hâlâ telefon numarası gerekir; bu yüzden gerçek adınızla kayıtlı ana hattınızı değil ayrı bir numara kullanın. Ancak kullanıcı adıyla bağlanıp numaranızı paylaşmadan da iletişim kurabilirsiniz; güvenilir küçük bir çevre için uygundur.',
                        'Uzun mesajlar, dosyalar ya da platformlar arası iletişim için PGP ile şifrelenmiş e-posta kullanın. Göndermeden önce açık anahtar parmak izlerini ikinci bir kanaldan doğrulayın.',
                        'Hangi aracı kullanırsanız kullanın, kimlik kartlarını, tıbbi kayıtları, adresleri, okulu ya da işyerini, biletleri ve kargo etiketlerini sohbetin dışında tutun. Göndermek zorundaysanız önce bulanıklaştırın, kırpın ve şifreleyin.',
                        'Kilit ekranı önizlemelerini kapatın, sohbet yedeklerinin şifreli olup olmadığını kontrol edin ve hassas görselleri ya da dosyaları bulut yedeklerinden uzak tutun. Telefonunuz kaybolursa ya da incelenirse, önizlemeler ve yedekler çoğu zaman mesajlaşma uygulamasının kendisinden fazlasını sızdırır.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'warning',
                    text: 'Uçtan uca şifreleme yalnızca aktarımı korur. Kilidi açık bir telefonu, ekran görüntüsünü, iletilmiş bir mesajı ya da bulut yedeğini korumaz. Doğru araç ilk adımdır; alışkanlıklar daha önemlidir.',
                },
            ],
        },
        {
            id: 'browsing',
            title: "Gezinme, Tor ve VPN'ler",
            level: 'basic',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Bu siteyi ziyaret ederken Tor Browser ya da güvendiğiniz bir VPN kullanın. Üçüncü taraf yansı siteler için önce onları kimin yönettiğini ve kurcalanıp kurcalanmadığını öğrenin.',
                        "Mümkünse JavaScript'i kapatın; en azından güvenmediğiniz sitelerde gelişigüzel izin vermeyin. JavaScript, parmak izi çıkarma ve davranış analizinin başlıca giriş kapısıdır.",
                        'Topluluk kimliğinizi ve gerçek kimliğinizi tek bir tarayıcıya sıkıştırmayın. Ayrı bir tarayıcı profili zayıf bir engeldir, çünkü cihaz, IP adresi ve tarayıcı parmak izi ortaktır; risk yüksekse ayrı bir tarayıcı, ayrı bir sistem hesabı ya da ayrı bir cihaz kullanın.',
                        'Eklentileri en aza indirin ve yalnızca resmi mağazalardan kurun. Her eklenti ziyaret ettiğiniz sayfaları görebilir, bazen değiştirebilir; ele geçirilmiş bir eklenti oturum çerezlerini çalabilir ya da betik enjekte edebilir. Artık kullanmadıklarınızı kaldırın.',
                        'Önemli adresleri elle yazın ya da yer imlerini kullanın. Özel mesajlardaki, e-postalardaki ya da arama reklamlarındaki giriş bağlantılarına tıklamayın.',
                        'Tarayıcınızı, işletim sistemini, yönlendirici aygıt yazılımını ve uygulamalarınızı güncel tutun; mümkünse otomatik güncellemeyi açın. Kullanmadığınız uygulamaları ve eklentileri kaldırın, güvenlik güncellemesi almayan cihazlarınızı değiştirin.',
                    ],
                },
                {
                    type: 'p',
                    text: "Tor ve VPN aynı şey değildir. Tor trafiğinizi birden çok aktarıcıdan geçirir ve gerçek IP'nizi gizler ama yavaştır ve çıkış düğümü şifrelenmemiş trafiği görebilir. VPN yalnızca sizinle VPN sunucusu arasındaki bağlantıyı şifreler; VPN işletmecisi gerçek IP'nizi ve gittiğiniz yerleri yine de görebilir.",
                },
                {
                    type: 'p',
                    text: "Güvenilir bir VPN, bir VPS üzerinde WireGuard ile kendiniz kurduğunuz bir VPN ya da iyi bir üne ve açık bir kayıt politikasına sahip ticari bir hizmet olabilir. İşletmecisi belli olmayan ücretsiz bir VPN kullanmayın. Kendi kurduğunuz VPN de görünmezlik pelerini değildir: VPS sağlayıcısı sunucunun IP'sini yine görebilir.",
                },
                {
                    type: 'p',
                    text: 'Tehdit modeliniz yüksekse Tor kullanın. Asıl amacınız yerel ağınızın ya da internet sağlayıcınızın sizi izlemesini engellemekse, güvenilir bir VPN genellikle yeterlidir. “VPN”i “tamamen anonim” ile eş anlamlı saymayın.',
                },
                {
                    type: 'p',
                    text: 'Gizli gezinme yalnızca cihazdaki izleri azaltır; sizi anonim yapmaz. Telefonunuzu ve bilgisayarınızı güçlü bir kilit ekranı parolasıyla kilitleyin, tam disk şifrelemesini ve otomatik güncellemeleri açın, konum, kamera, mikrofon, fotoğraflar ve erişilebilirlik izinlerini gözden geçirin, mümkünse reklam kimliğini kapatın ve bir izleyici engelleyici kullanın. Genel Wi-Fi ağlarını ve ortak bilgisayarları güvenilmez ortamlar sayın: hassas hesaplara giriş yapmayın, sertifika ya da yapılandırma profili kurmayın, işiniz bitince oturumu kapatın ve yerel verileri temizleyin. Gerçek anonimlik ağ katmanının (Tor ya da VPN), tarayıcı parmak izinin ve hesap ayrımının bir araya gelmesinden doğar.',
                },
            ],
        },
        {
            id: 'official-site',
            title: '“Resmi site” kesinlikle güvenli demek değildir',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Burası projenin resmi sitesi ve kodu açık ve denetlenebilir tutmaya çalışıyoruz. Ama “resmi” yalnızca proje tarafından yönetildiği anlamına gelir; ele geçirilemeyeceği anlamına gelmez. Dünyada mutlak güvenli bir sistem yoktur. Kendi mantığımızda hiçbir kusur olmasa bile, yukarı akışta herhangi bir yerdeki sorun tarayıcınızda çalışan uygulamayı etkileyebilir.',
                },
                {
                    type: 'ul',
                    items: [
                        'Bağımlılık tedarik zinciri: bir npm paketi, açık kaynak kütüphane ya da derleme aracı zehirlenebilir ya da uzaktan kod çalıştırmayın (RCE) açığı ortaya çıkabilir. Kendi kodumuzun tek satırını değiştirmeden etkilenebiliriz.',
                        'Barındırma ve dağıtım: bir barındırma platformu, CI/CD hattı, alan adı, CDN ya da yönetici hesabı ele geçirilir ve sayfa değiştirilir veya içine zararlı betik yerleştirilir.',
                        'Üçüncü taraf kaynaklar: analiz araçları, yazı tipleri, simgeler, destek bileşenleri ya da başka dış betikler ele geçirilip sayfanın içinde kod çalıştırabilir.',
                        'Kendi ortamınız: bir tarayıcı eklentisi, klavye uygulaması, vekil sunucu aracı ya da işletim sistemi ele geçirilmişse, “normal görünen” bir sayfa bile tehlikeli olur.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Yani: yalnızca “resmi site” diye gerçek adınızı, kimlik belgelerinizi, adresinizi ya da işyerinizi girmeyin. Önemli işlemlerden önce alan adını ve sertifikayı kontrol edin. Bağımsız yedekler tutun. Sayfa tuhaf davranırsa, sertifika uyarısı gösterirse ya da beklenmedik biçimde yönlendirirse kullanmayı bırakın ve güvenilir bir kanaldan bildirin. Tehdit modeliniz yüksekse kendiniz barındırmayı, sürümleri sabitlemeyi ve her güncellemeyi incelemeyi düşünün.',
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: 'Güvenlik, bir kez kontrol edince sizi sonsuza dek güvende tutan bir şey değildir. Olasılığı düşürmenin ve zararı sınırlamanın süregiden işidir. Resmi siteyi, görece güvenilir ama yine de dikkat gerektiren bir araç olarak görün; bir kasa olarak değil.',
                },
            ],
        },
        {
            id: 'money',
            title: 'Para ve kripto para: kolaylık ve gizlilik farklı şeylerdir',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Aşağıdakiler kişisel para yönetimine dair genel tavsiyelerdir; projenin resmi bir rehberi ya da bağış politikası değildir. Amaçla başlayın: günlük küçük harcamalar, bağış almak, uzun vadeli birikim ya da gizliliğin önemli olduğu işlemler. Farklı amaçlar için farklı cüzdanlar kullanın ve tüm varlıklarınızı tek bir yerde tutmayın.',
                },
                {
                    type: 'ul',
                    items: [
                        "İtibari paraya giriş ve çıkış gereken küçük, günlük tutarlar için düzenlemeye tabi bir KYC borsası ya da saklamalı bir cüzdan kabul edilebilir; yeter ki tutar kaybetmeyi göze alabileceğiniz sınırda kalsın. KYC'nin bedeli kimliğinizin fonlara bağlanmasıdır; yani anonimlik aracı değildir.",
                        "Daha büyük tutarlar ya da gizliliğin daha önemli olduğu durumlar için saklamasız bir cüzdan ve bir DEX veya zincir üstü takas kullanın, özel anahtarları kendiniz tutun. DEX'ler genellikle KYC istemez ama zincir herkese açıktır, likidite ve kayma riskleri daha yüksektir ve sahte tokenler yaygındır.",
                        "Cake Wallet: Monero, Bitcoin, Ethereum ve daha fazlasını destekleyen, yerleşik takas özelliği olan açık kaynak, saklamasız, çok para birimli bir cüzdan. XMR'yi başka para birimlerine çevirmek için pratiktir. Takaslar genellikle üçüncü taraf likidite sağlayıcıları tarafından gerçekleştirilir ve bazı yollar KYC gerektirebilir; küçük bir tutarla deneyin ve devam etmeden önce paranın ulaştığını doğrulayın.",
                        "Monero GUI: Monero'nun resmi cüzdanı. Yerel bir tam düğüm (monerod) çalıştırabilir. Kendi düğümünüz en iyi gizliliği ve doğrulamayı sağlar ama blok zinciri büyüktür, ilk eşitleme yavaştır ve disk ile bant genişliği tüketir; bu sıradan kullanıcılar için zahmetli olabilir. Uzak düğüm daha kolaydır ama düğüm işletmecisi IP'nizi ve sorgu düzenini görebilir.",
                        "Bitcoin Core: Bir Bitcoin tam düğümü en güvenilir doğrulamayı sağlar ama zincirin boyutu ve eşitleme maliyeti daha da yüksektir. Electrum Personal Server ya da Sparrow gibi araçlarla eşleştirip kendi düğümünüzü kullanırken doğrulamayla gizliliği dengeleyebilirsiniz. Not: BTC anonim değil, takma adlıdır; adresin yeniden kullanılması ve KYC'li işlemler ödemeleri bağlamayı kolaylaştırır.",
                        'BTC mi Monero mu: BTC son derece merkeziyetsizdir, yaygın olarak kabul görür ve şeffaf bir defteri vardır; bu da onu bağışlar, muhasebe ve uzun vadeli birikim için uygun kılar. Monero varsayılan olarak gizlidir; işlemlerinin herkese açık biçimde bağlanmasını istemeyen bireylere uyar. Amaca göre ayırabilirsiniz; biri ya da öteki diye bir şart yoktur.',
                        "Bağış almak: ayrı bir alım adresi kullanın, BTC gibi yaygın bir varlığı tercih edin ve kaynağın ve amacın kaydını tutun. Bağış fonlarını kişisel cüzdanlarla karıştırmayın ve kaynağı bilinmeyen büyük transferleri kabul etmeyin. BTC'nin şeffaf defteri kamuya açık muhasebeyi kolaylaştırır; Monero daha iyi gizlilik sunar ama opaklığı, kamuya açık denetim gerektiren bağışlar için onu uygunsuz kılar.",
                        'Kirli para riski: zincir üstü varlıkların temiz olduğuna dair hiçbir garanti yoktur. Gelen coinler dolandırıcılıktan, kumardan, yaptırım altındaki adreslerden ya da çalıntı fonlardan gelmiş olabilir. Zincir analizi şirketleri adreslere puan verir ve borsalar bu yüzden hesabınızı dondurabilir. Yabancılardan gelen “ucuz coin” ya da “şunu senin cüzdanından geçireyim” isteklerini kabul etmeyin; sizi bir kara para aklama zincirinin parçası yapabilir.',
                        'Kurtarma ifadelerini çevrimdışı saklayın: kâğıda ya da metale yazın, asla fotoğrafını çekmeyin, parola yöneticisine, bulut sürücüsüne veya sohbete koymayın ve hiçbir web sitesine yazmayın. Kurtarma ifadesi paranın kendisidir; gören herkes bütün varlığı alabilir.',
                        'Büyük tutarlar için donanım cüzdanı kullanın; farklı amaçlar için ayrı cüzdanlar kullanın; her seferinde küçük bir tutarla deneyin; göndermeden önce adresi cihazın ekranında doğrulayın.',
                        "Cüzdanları yalnızca resmi siteden ya da resmi uygulama mağazası bağlantılarından indirin. Sahte uygulamalara, sahte destek temsilcilerine, sahte airdrop'lara, cüzdandaki varlığı boşaltan bağlantılara ve “varlık kurtarma” dolandırıcılıklarına dikkat edin. Airdrop almak ya da cüzdanı doğrulamak için kurtarma ifadesini girmeyin ve kullanmadığınız token onaylarını geri alın.",
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Bu bölüm kişisel paranın ve gizliliğin korunmasıyla ilgilidir. Kara para aklama, vergi kaçırma, yaptırımları aşma ya da dolandırıcılık için bir rehber değildir. Gizlilik teknolojisinin kendisi suç değildir; onu kötüye kullanmak suçtur. Yerel yasalara uyun.',
                },
                {
                    type: 'p',
                    text: 'Mevzuat notu: tutar ne olursa olsun, bildirimden, vergiden ya da borsa risk kontrollerinden kaçmak için işlemleri bilerek bölmeyin. Bildirilmesi gerekeni bildirin ve tutmanız gereken kayıtları tutun.',
                },
                {
                    type: 'p',
                    text: 'Şüpheli bir fon alırsanız: aceleyle taşımayın ya da harcamayın. Kanıtları saklayın, cüzdanınızın ya da borsanın uyum ekibiyle iletişime geçin ve gerekirse bir avukata danışın.',
                },
            ],
        },
        {
            id: 'phishing',
            title: 'Oltalama ve sosyal mühendislik: beş tehlike işareti',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Sosyal mühendislik koda değil, insana saldırır. Önce güven kazanır, sonra baskı yaratır ve sonunda bilgiyi kendi elinizle vermenizi ya da bağlantıya kendiniz tıklamanızı sağlar. Artık yapay zekâ akıcı ve dilbilgisi kusursuz mesajlar yazabiliyor; kısa ses ya da video kayıtlarından ses ve yüz klonlayabiliyor. Bu yüzden kötü dilbilgisi ya da yazım hatası artık güvenilir bir uyarı işareti değil. Doğrulama kodunu kendiniz gönderirseniz hiçbir teknik beceri sizi koruyamaz.',
                },
                {
                    type: 'ul',
                    items: [
                        'Ani yakınlık ya da tesadüf: biri tanışır tanışmaz sizi olağanüstü iyi anlıyor, sürekli mesaj atıyor ve samimiyeti aceleye getiriyor; ya da “yanlış numara” diyen bir yabancı yavaşça yüksek kazançlı yatırım veya iyi maaşlı iş teklifine getiriyor.',
                        'Aciliyet ve korku: “hemen yap”, hesabınız kapatılacak, bir yakının başı dertte, polis sizi arıyor, fırsatı kaçıracaksınız; ya da arayan biri paranızın riskte olduğunu ve “güvenli hesaba” taşınması gerektiğini söylüyor.',
                        'Otorite iddiası: kendini yönetici, moderatör, resmi destek, polis memuru, doktor ya da yatırım danışmanı olarak tanıtıyor veya gerçek bir şirketin numarasını taklit ediyor.',
                        'Gerekenden fazlasını istemek: okul, şehir, adres, kimlik belgeleri, banka kartı, ses, video, doğrulama kodu, ekran paylaşımı, uzaktan erişim ya da QR kod okutmak.',
                        'Yalnızlaştırma ya da gizlilik: kimseye söylememenizi, başka bir platforma geçmenizi, bir bağlantıya tıklamanızı, bir uzaktan erişim aracı kurmanızı ya da ödeme nedenini gizli tutmanızı istiyor.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Bunlardan biri görünürse durun. Telefonu kapatın ya da mesajı kapatın ve karşı tarafın gönderdiği bağlantı, numara veya QR koddan değil, zaten bildiğiniz resmi web sitesinden ya da resmi uygulamadaki girişten doğrulayın. Arama sonuçlarının en üstündeki destek numarasına da doğrudan güvenmeyin. Baskı altında karar vermeyin. Doğrulama kodlarını, parolaları, kurtarma kodlarını ve kurtarma ifadelerini asla kimseye vermeyin; beklenmedik bir oturum açma isteğini onaylamayın; uzaktan kontrol yazılımı kurmayın; parayı “güvenli hesaba” taşımayın ya da hediye kartı, kripto veya havale ile ödeme yapmayın. Zaten tıkladıysanız ya da ödeme yaptıysanız hızlı davranın: temiz bir cihazdan parolaları değiştirin, resmi numaradan bankanıza veya platforma ulaşın, platforma ve yerel tüketiciyi koruma kurumuna ya da polise bildirin.',
                },
                {
                    type: 'warn',
                    kind: 'tip',
                    text: 'Size gerçekten saygı duyan biri, “önce bunu doğrulamam gerek” dediğiniz için kızmaz. O anda patlayan, tehdit eden ya da baskı yapan biri zaten bir tehlike işaretidir. Görüntülü aramadaki tanıdık ses ve yüz de klonlanabilir; para isteyen ya da acil yardım isteyen biri olduğunda kapatın ve zaten bildiğiniz numaradan geri arayın.',
                },
            ],
        },
        {
            id: 'scenario',
            title: 'Senaryo: neredeyse başarılı olan bir sosyal mühendislik girişimi',
            level: 'basic',
            blocks: [
                {
                    type: 'quote',
                    text: 'Xiao Lu toplulukta ilaç deneyimini paylaştı. Birkaç gün sonra “A-Lan” adında biri ona yazdı: “Yazdıkların çok gerçek geldi. Ben de benzer şeyler yaşadım. Konuşabilir miyiz?”',
                },
                {
                    type: 'p',
                    text: "A-Lan sohbette iyiydi. Xiao Lu'nun hangi oyunu sevdiğini hatırlıyor, keyfi kaçtığında onu teselli ediyor ve bilgi için hiç acele etmiyordu. İki hafta sonra A-Lan, “bot olmadığını” doğrulamak için sesli mesaj istedi. Birkaç gün sonra da Xiao Lu'nun da belli bir şehirde olup olmadığını sordu ve gelecek ay oraya gelebileceğini söyledi. Xiao Lu geniş bir bölgeden bahsetti ama adres vermedi.",
                },
                {
                    type: 'p',
                    text: 'Sonra bir gece işler değişti. A-Lan bir bağlantı gönderdi: “Toplulukta hesap çalınıyormuş. Hesabını kaybetmemek için buradan doğrula.” Sayfa resmi siteye neredeyse tıpatıp benziyordu ve kullanıcı adıyla parola istiyordu. Hemen ardından A-Lan kendi hesabının dondurulduğunu söyleyip 0.05 BTC borç istedi, ertesi gün geri ödeyeceğine söz verdi.',
                },
                {
                    type: 'p',
                    text: "Xiao Lu neredeyse tıklayacaktı. Onu üç şey durdurdu. Birincisi, resmi yetkililer asla özel mesajla giriş bağlantısı göndermez. İkincisi, karşı taraf sürekli aciliyet yaratıyordu: “hemen yap yoksa çok geç olacak.” Üçüncüsü, A-Lan bir an şehrini soruyor, sonraki an para istiyordu; zamanlama fazla düzgündü. Tıklamadı. Resmi siteyi kendisi açtı, duyurulardan böyle bir “hesap kaybı doğrulaması” olmadığını teyit etti, sonra konuşmanın ekran görüntüsünü alıp bildirdi ve hesabı engelledi. A-Lan dolandırıcılığın tutmadığını anlayınca önce sinirlenip Xiao Lu'yu suçladı, sonra hesabını sildi.",
                },
                {
                    type: 'p',
                    text: 'Saldırı zinciri tipiktir: yakınlık kurulur, küçük isteklerle uyum sınanır, adım adım ilişkilendirilebilir bilgi toplanır, bir acil durum yaratılır ve son olarak bir oltalama bağlantısına ya da para transferine geçilir. Her adım zararsız görünür; bir araya geldiklerinde tehlikelidirler.',
                },
                {
                    type: 'ul',
                    items: [
                        'Yavaşlayın. Hemen karar vermenizi isteyen her talep bekleyebilir.',
                        'Başka bir kanaldan doğrulayın. Karşı tarafın verdiği bağlantı ya da iletişim bilgisi yerine resmi siteyi, resmi duyuruları ya da zaten tanıdığınız bir yöneticiyi kullanın.',
                        'Bilgiyi en azda tutun. Ses, video, kimlik belgeleri, adres, doğrulama kodları ve kurtarma ifadeleri bir sohbet için asla gerekli değildir.',
                        'Reddetmek kibar olabilir: “Bunu paylaşmak bana iyi gelmiyor”, “Resmi siteye kendim bakacağım”, “Doğrulama kodunu kimseye vermem.”',
                        'Kanıtları saklayın ve bildirin. Ekran görüntüsü alın, hesap kimliğini ve zaman çizelgesini kaydedin ve yöneticilere ya da platforma iletin. Kişiyle tek başınıza tartışmaya devam etmeyin.',
                    ],
                },
            ],
        },
        {
            id: 'persona',
            title: 'İnternette sohbet: bağlantı kurulmadan bir karakteri sürdürmek',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Burada “karakter” ayrıntılı bir sahte kimlik değildir. En az bilgi içeren, tutarlı ve doğrulanamayan bir dış görünüştür. Amaç insanları kandırmak değil, gerçek hayatınızın gereksiz ayrıntılarını sohbetin dışında tutmaktır.',
                },
                {
                    type: 'ul',
                    items: [
                        'Yalnızca en temel profili hazırlayın: bir takma ad, geniş bir yaş aralığı, geniş bir meslek yönü ve iki üç sıradan hobi. Belirli bir okul, işyeri, mahalle, doğum günü ya da aile uydurmayın.',
                        'Tutarlı olun. Profili şifreli bir notta tutun; bugün 20, yarın 25 olmayın. Ama gerekenden fazla ayrıntı da uydurmayın; ne kadar basit olursa takılacak o kadar az şey olur.',
                        'Doğrulanamaz tutun. Bölgenizi yalnızca geniş bir alan ya da ülke olarak, işinizi yalnızca “tasarımla uğraşıyorum”, “kod yazıyorum” ya da “öğrenciyim” diye, programınızı yalnızca “son zamanlarda” diye anlatın. Konumu bulunabilecek fotoğraflar paylaşmayın.',
                        'Bölmelere ayırın. Ayrı hesap, ayrı e-posta, ayrı tarayıcı profili. Gerçek hesaplarınızın bulunduğu cihazda topluluk kimliğinizle oturum açmayın. Profil resimlerini ya da fotoğrafları tekrar kullanmayın.',
                        'Yazım tarzınızdan bağlantı kurulmasını önleyin. Aynı tanıtım yazısını farklı platformlara yapıştırmayın. Belirgin tekrarlayan sözlerden kaçının. Kimlikleriniz arasında beğeni, paylaşım ya da etkileşim olmasın.',
                        "Sesten ve videodan kaçının. Sesli mesaj göndermeyin, görüntülü arama yapmayın, özçekim paylaşmayın. Fotoğraf kaçınılmazsa yüzsüz, arka plansız ve EXIF'siz bir tane kullanın; yansımaları ve masadaki ayrıntıları kontrol edin.",
                        'Sohbette sorular, belirsizlik ve konu değişiklikleri kullanın. Her soruya cevap borçlu değilsiniz. “Bunu konuşmamayı tercih ederim” ve “o önemli değil” tam cümlelerdir.',
                        'Dramatik hikâyeleri kendiliğinden anlatmayın. Karakter ne kadar sıradan ve sıkıcıysa o kadar güvenlidir. Gerçek bir kişiyi, bir yetkiliyi ya da bir uzmanı taklit etmeyin.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Karakter bir suç aracı değildir. Onu dolandırmak, birini taklit etmek, yasal sorumluluktan kaçmak ya da başkalarına zarar vermek için kullanmayın. Amacı gizliliktir, aldatma değil.',
                },
                {
                    type: 'p',
                    text: 'Bir şey ağzınızdan kaçarsa: paniğe kapılıp üstüne daha çok yalan yığmayın. Neyin sızdığını not edin, gerçek kimliğinize bağlanıp bağlanamayacağını değerlendirin ve gerekirse hesap değiştirin, iletişimi kesin ve etkilenebilecek arkadaşlarınızı uyarın. Küçük bir hata genellikle toparlanmaya yer bırakır.',
                },
            ],
        },
        {
            id: 'scenario-questioning',
            title: 'Senaryo: “kendini mahvediyorsun” kendini kanıtlama tuzağından çıkmak',
            level: 'basic',
            blocks: [
                {
                    type: 'quote',
                    text: '“Kendini mahvediyorsun.” “Ailen buna nasıl izin veriyor?” “İnternette kandırılmışsın.”',
                },
                {
                    type: 'p',
                    text: 'Bunlar soru değil, kanca. “Kendini mahvediyorsun” bir ebeveynden de gelebilir, anonim bir sohbet odasındaki yabancıdan da. Bu, ahlaki bir yargının gerçek tahmini kılığına sokulmasıdır: neyin, nasıl mahvolduğunu ve kanıtın ne olduğunu söylemez. Sadece ispat yükünü size bırakır. Tuzağın amacı size “ben haklıyım” dedirtmek değil, “ben yanlış değilim” dedirtmektir. Bu soruyu kabul ettiğiniz an, zaten içeridesiniz. Karşı tarafın istediği cevap değil, sizin suçluluğunuz ve itaatinizdir. Açıkladıkça daha fazla malzeme verirsiniz. Çıkış yolu kazanmak değil. Çıkış yolu, çekilmektir: bu yargılamaya katılmamaktır.',
                },
                {
                    type: 'mermaid',
                    code: `flowchart TD
    A["Kendini mahvediyorsun"] --> B["Hayır"]
    B --> C["O zaman ne kullanıyorsun?"]
    C --> D["Dozu ne?"]
    D --> E["Nereden alıyorsun?"]
    E --> F["Ailen biliyor mu?"]
    F --> G["Hangi şehirdesin?"]
    G --> H["Bir sonraki randevun ne zaman?"]
    H --> I["İlişkilendirilebilir tam profil"]
    B --> J["Kendini kanıtladıkça"]
    J --> K["Karşı tarafın malzemesi artar"]
    K --> I`,
                    caption:
                        'Zincir “kaç yaşındasın” ile değil, “kendini mahvediyorsun” ile başlar. Kendini kanıtlama başladığında sorular ilaç, aile, yer ve zaman boyunca devam eder; açıkladıkça zincir daha da tamamlanır. Şema sentetiktir ve gerçek bir sohbete karşılık gelmez.',
                },
                {
                    type: 'p',
                    text: 'Parçalara ayırınca zincirin üç bölümü var. Kimlik zinciri yaş, sınıf, şehir, okul veya hastane ve randevu zamanlarını birbirine bağlar. Tıbbi zincir ilacı, dozu, nereden geldiğini, ailenin bilip bilmediğini ve paranın nereden geldiğini bağlar. Duygusal zincir ise karşı tarafın kimliğini sorgulaması, sizin kendinizi kanıtlamaya başlamanız, karşı tarafın etiket yapıştırması ve sizin daha sert kanıtlamaya çalışmanızdır. İlk ikisi bilgi, üçüncüsü motordur. İnsanı tuzağa çeken genellikle ilk soru değil, “onların söylediği türden biri olmadığımı kanıtlamalıyım” düşüncesidir.',
                },
                {
                    type: 'ul',
                    items: [
                        'Kimlik zinciri: yaş, sınıf, şehir, okul veya hastane, randevu zamanları.',
                        'Tıbbi zincir: ilaç, doz, nereden geldiği, ailenin bilip bilmediği, paranın nereden geldiği.',
                        'Duygusal zincir: sorgulama, kendini kanıtlama, etiket, daha sert kanıtlama, daha fazla açıklama.',
                    ],
                },
                {
                    type: 'p',
                    text: "Bu yüzden savunmanın ilk adımı daha mükemmel bir cevap değildir. Karşı tarafın ne yaptığını ayırt etmektir. Ahlaki bir yargılamanın yanlışlanabilir bir sonucu yoktur; sizi çoktan mahkum etmiş birini veriyle ikna edemezsiniz. Oysa olgusal bir hata parçalanabilir. Cevaplamadan önce kendinize sorun: karşı taraf bir olguyu mu tartışıyor, yoksa kendimi kanıtlamamı mı istiyor? İkincisiyse şöyle diyebilirsiniz: “HRT'ye karşı olabilirsin, ama ‘kendini mahvediyorsun’ senin yargın, benim olgum değil. Benim tıbbi durumum bu sohbetin parçası değil.” Kimseye varoluşunuzu savunmak zorunda değilsiniz. Sadece hangi olguları düzeltmeye değer olduğuna karar vermeniz gerekir.",
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Karşı taraf psikiyatrik teşhisler veya “bağımlılık” gibi sözlerle etiket yapıştırmaya başladığında bu bir sohbet değildir. Bu, sizi sınıflandırılabilir ve aranabilir bir nesneye dönüştürmektir. Bu anda en güvenli cevap daha doğru bir açıklama değil, sohbeti bitirmektir.',
                },
                {
                    type: 'ul',
                    items: [
                        'Çerçeveyi kabul etmeyin: varoluşunuzu savunmayın ve “kendini mahvediyorsun” sözünü çürütmeniz gereken bir suçlama olarak görmeyin.',
                        'Özel sorulara cevap vermeyin: yaş, doz, reçete, aile, şehir ve randevu zamanları bir sohbet için gerekli değildir.',
                        "Konuyu “ben”den “iddia”ya taşıyın: ilacımı mı soruyorsunuz, yoksa HRT'nin riskleri hakkında bir iddia mı ortaya atıyorsunuz? İkincisi açık literatürle tartışılabilir.",
                        'Kavga için kalmayın: olguları söyledikten sonra durun. Karşı taraf teşhis koymaya devam ederse görmezden gelin, kanalı değiştirin, pencereyi kapatın.',
                        'Zaten fazla şey söylediyseniz: ayrıntı eklemeyi bırakın, neyin sızdığını not edin, gerçek kimliğinizle ilişkilendirilip ilişkilendirilemeyeceğini değerlendirin. Gerekirse takma adınızı veya hesabınızı değiştirin ve etkilenebilecek kişileri uyarın.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Karşılık vermeye karar verirseniz iki katmanı ayırın: olgular katmanı ve değerler katmanı. Olgular katmanı yanlış iddiayı parçalar; değerler katmanı sizi yargılamak için kullandığı ölçütü parçalar. İkisi de kişisel verilerinize dokunmaz. Olgular katmanı üç adımda ilerler: mantıksal sorunu gösterin, kamuya açık olguyu verin ve durun.',
                },
                {
                    type: 'ol',
                    items: [
                        'Mantıksal sorunu gösterin: karşı taraf argüman yerine ahlaki bir yargı veya teşhis etiketi kullanıyor. “Kanıt yerine ‘kendini mahvediyorsun’ diyorsun.”',
                        'Kamuya açık olguyu verin: yalnızca açık bilgi kullanın, kendi rejiminizi anlatmayın. “Estradiol bir PED değildir; bağımlılık onun farmakolojik özelliklerinden biri değildir; literatür onun ödül sistemini düzenlediğini söyler, bağımlılık yaptığını değil.”',
                        'Kavga için kalmayın: olguları söyledikten sonra durun. “Olgular ortada. Bana teşhis koymaya devam etmek istiyorsan o senin bileceğin iş, ama ben kalmıyorum.”',
                    ],
                },
                {
                    type: 'quote',
                    text: 'Karşı taraf: “Hormonlar uyuşturucudur, sen kontrol altındasın.” Siz: “Hormonlar uyuşturucu değildir. Estradiol bir PED değildir ve sportif performansı artırmaz; bağımlılık onun farmakolojik özelliklerinden biri değildir; klinikte yerine koyma tedavisi için kullanılır, terapötik aralığı ve izleme göstergeleri vardır. Literatür onun ödül sistemini düzenlediğini söyler, bağımlılık yaptığını değil. Literatürü tartışmak istiyorsan derleme verebilirim; bana teşhis koymak istiyorsan bu konu burada bitiyor.”',
                },
                {
                    type: 'p',
                    text: 'Değerler katmanı farklı bir rakip tipine uygundur: kendini liberal, otorite karşıtı ve “mantıklı” bir geek olarak tanımlayan kişi. Bu tipte olgular çoğu zaman yetmez, çünkü açıklamanızı yeni bir tartışma malzemesi yapar. Daha etkili hamle, onun çerçevesini aynalamaktır: haklı olduğunu kanıtlamayın, onun kendini kanıtlamasını sağlayın. Şöyle sorabilirsiniz: “Sen liberal değil miydin? O zaman neden bedenimi yönetmek için ataerkil kuralları destekliyorsun? Otorite karşıtı değil miydin? O zaman neden şimdi iktidarın yanında durup bedenim hakkında karar verme hakkımı elimden almaya çalışıyorsun?” Amaç onu ikna etmek değil, çevredekilere onun bahsettiği özgürlüğün yalnızca kendisi için geçerli olduğunu göstermektir. Bu hamle yalnızca kendi imajını önemseyen kişilerde işe yarar. Sizi yalnızca aşağılamak veya tüketmek isteyen biri konuyu değiştirir ve siz sürüklenirsiniz. Bu yüzden karşılık vermek isteğe bağlıdır, ama çekilmek her zaman varsayılandır.',
                },
                {
                    type: 'quote',
                    text: 'Siz: “Sen liberal değil miydin? O zaman neden ‘beden şöyle olmalı’ diyen ataerkil kuralları kullanıyorsun? Geek değil miydin? Geekler keyfi iktidara karşı çıkmaz mı? O zaman neden şimdi iktidar adına bedenim hakkında karar vermeye çalışıyorsun?” Karşı taraf “öyle demek istemedim” diye açıklamaya başlarsa, kendi kendini kanıtlama tuzağına zaten düşmüştür.',
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: 'Hem profesyonel bilgi hem de aynalı karşılık, çerçeveleri parçalamak içindir, kimlik açıklamak için değil. “Açık derlemeler şöyle diyor” deyin, “ben bunun üzerine çalışıyorum” demeyin; “neden bedenimi ataerkillikle yönetiyorsun” diye sorun, “çünkü ben de kullanıyorum” diye eklemeyin. Birincisi kamusal bilgi, ikincisi uzmanlığınızı, geçmişinizi ve ilacınızı yeni ilişkilendirme noktalarına dönüştürür. Bu vaka sentetiktir. Gerçek bir sohbet kaydını olduğu gibi yayımlamayın: takma adlar, zaman damgaları, kanal adları, dozlar ve doğum günü paylaşımları hepsi ilişkilendirilebilir parçalardır.',
                },
            ],
        },
        {
            id: 'family',
            title: 'Aileyle yaşamak: kontroller, ilaçlar ve saklamak',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Çoğu insan için risk karanlık ağ değil; yemek masası, yatak odası ve sırt çantasıdır: bir ebeveyn kapıyı çalmadan girer, çekmeceyi karıştırır, telefonu kontrol eder ya da gelişigüzel “Ne içiyorsun?” diye sorar. Amaç kusursuz bir yalan değil; rutini kısa tutmak, daha az iz bırakmak ve sorgulandığında sakin kalmaktır.',
                },
                {
                    type: 'p',
                    text: 'Önce şunu netleştirelim: kullandığınız ilaç yüzünden bir ebeveyn size vurabilecekse, bu bir “aile meselesi” değil, şiddettir. Aşağıdaki adımlar geçici risk azaltmadır, uzun vadeli bir çözüm değil. Mümkün olan en kısa sürede güvendiğiniz bir yetişkin, doktor, sosyal hizmet uzmanı ya da yerel bir destek kuruluşu bulun ve birlikte bir güvenlik planı yapın.',
                },
                {
                    type: 'p',
                    text: 'Önce tabletinizin gerçekten dil altı kullanılmak üzere olduğunu doğrulayın. Her estradiol tableti dil altı ya da yanak içi kullanıma uygun değildir; bazıları yutulmak üzere tasarlanmıştır. Reçeteye, prospektüse ve doktorunuza ya da eczacınıza uyun. Kullanım yolunu kendi başınıza değiştirmeyin. Aşağıdakiler yalnızca zaten dil altı kullanmanız söylenmişse fark edilme olasılığını azaltmakla ilgilidir; doz tavsiyesi değildir.',
                },
                {
                    type: 'p',
                    text: 'Ağzınızda dil altı tablet varken konuşup hiçbir şey belli etmemenin garantili bir yolu yoktur. En güvenli yol, tablet erirken konuşmamaktır: dilinizin altına koyun, ağzınızı kapalı tutun ve çoğu eriyene kadar bekleyin. Estradiol tabletleri genellikle birkaç dakikadan on dakikanın üstüne kadar sürer; konuşmak, yutkunmak ve dilinizi oynatmak tableti yerinden oynatıp yuttuğunuz miktarı artırabilir.',
                },
                {
                    type: 'p',
                    text: 'Tablet ağzınızdayken bir ebeveyn seslenirse: cevap vermek için ağzınızı açmayın. Masaya vurun, “Banyodayım, bir dakika” diye mesaj atın ya da bir yudum su alıp çalkalıyormuş gibi yapın. Mutlaka cevap vermeniz gerekiyorsa “Geliyorum” ya da “Dişimi fırçalıyorum” gibi mümkün olan en kısa sözü söyleyin ve ağzınızı yeniden kapatın. Normal bir sohbet sürdürmeye çalışmayın. Daha iyisi önceden plan yapmaktır: duş alırken, diş fırçalarken, üstünüzü değiştirirken, çöpü çıkarırken ya da kilitli bir odayı toplarken kullanın ve kendinize 10–15 dakika ayırın.',
                },
                {
                    type: 'p',
                    text: 'İlacınızla yaklaşık aynı boyutta bir nane şekeri ya da vitamin tabletiyle alıştırma yapın (gerçek hapla tekrar tekrar alıştırma yapmayın). Dilinizin altına koyun, beş dakikalık bir zamanlayıcı kurun ve konuşmamayı, başınızı sallamayı, telefonu işaret etmeyi, yazmayı ve yavaş yürümeyi deneyin. Birkaç turda sınırınızı görürsünüz. “Alışmak” için fazladan doz almayın.',
                },
                {
                    type: 'p',
                    text: 'Görülürseniz: kapmayın, bir avuç yutmayın ve karşınızdaki ambalajı çoktan okuduysa “şeker” diye diretmeyin. Sakin kalın ve ilacı kaldırın. Reçeteliyse “Doktorumun söylediği gibi kullanıyorum ve şu an bunu konuşmak istemiyorum” diyebilirsiniz. Değilse olabildiğince az konuşun, odadan çıkın ve karmaşık bir tıbbi hikâye uydurmayın. Karşınızdaki şiddete başvurabilecekse kapıya giden yolu açık tutun, sırtınızı dönmeyin ve tartışmayın.',
                },
                {
                    type: 'p',
                    text: 'Enjeksiyonları saklamak daha zordur ve daha iyi hijyen gerektirir. Yalnızca kapıyı kilitleyebildiğiniz, ellerinizi yıkayabildiğiniz ve malzemeleri düz bir yere koyabildiğiniz bir yerde enjeksiyon yapın. Temiz bir kâğıt havlu serin; alkollü pamukları, pamuğu, iğneleri ve kesici alet kutusunu el altında tutun ve doktorun ya da hemşirenin öğrettiği sırayı izleyin. Acele etmeyin. Acele, kötü ışık ve bölünmek, fark edilmekten daha tehlikelidir. Eğitim almadıysanız bir sağlık çalışanından öğrenmeyi isteyin; doğaçlama yapmayın. Bu bir enjeksiyon rehberi değildir; doz, bölge, sıklık ve enjeksiyonun uygun olup olmadığı reçetenize ve sağlık çalışanına göre belirlenir.',
                },
                {
                    type: 'p',
                    text: 'İğneler yalnızca tek kullanımlıktır: birini açın, bir kez kullanın ve hemen kapaklı bir kesici alet kutusuna ya da kalın, sert bir kaba atın. Temizleyip dezenfekte ederek sonraya saklamayın, tekrar kullanmayın ya da paylaşmayın. Kesici alet kutusunu kilitli bir kutuda tutun. İğneleri asla mutfak çöpüne, naylon poşetlere ya da tuvalete atmayın. Kullanılmış iğnelerin kapağını geri takmayın; mutlaka takmanız gerekiyorsa tek elle yapın.',
                },
                {
                    type: 'p',
                    text: 'Saklama yerleri: bilinen yerler işe yarayabilir ama onları “kuru, karanlık, serin, sabit ve gelişigüzel aranmayan” diye seçin. Yatak başlığının arkası ya da çekmecenin arka paneli, içinde nem alıcı olan kapalı bir poşet için uygundur. Sırt çantası astarı yalnızca kısa yolculuklar içindir, uzun süreli saklama için değil; okul çantaları aranabilir. Hiç yerinden oynamayan bir saklama kutusu, kalorifere, pencereye, banyoya ya da arabaya yakın değilse uygundur. Eski ders kitaplarının arası düz blister ambalajlar için uygundur; ezmeyin ve okulun ya da kütüphanenin kitaplarını kullanmayın.',
                },
                {
                    type: 'p',
                    text: 'Daha iyi bir varsayılan, bildiğiniz sabit bir yerde duran küçük, kilitli bir kutudur: dolabın üstü, yatağın altının en dibi ya da yalnızca sizin kullandığınız başka bir yer. Kilitli bir kutuyu hatırlamak, sürekli değişen saklama yerlerinden daha kolaydır ve kazara bulunma olasılığı daha düşüktür. İlaçları etiketsiz şişelere, yiyecek kavanozlarına ya da takviye şişelerine koymayın; acil bir durumda yanlış şeyi alabilirsiniz. Orijinal ambalajı ve reçete etiketini kilitli kutunun içinde tutun. Mutlaka kamuflaj bir kap kullanmanız gerekiyorsa içine ilacın adını, dozunu ve tarihi yazın.',
                },
                {
                    type: 'p',
                    text: 'İlaçları banyoda (nem), mutfakta (ısı ve yağ), pencere kenarında ya da kaloriferin üstünde (ısı), arabada (sıcaklık dalgalanmaları), dondurucuda (donma bazı ilaçlara zarar verebilir) ya da evcil hayvanların veya küçük çocukların ulaşabileceği bir yerde saklamayın.',
                },
                {
                    type: 'p',
                    text: 'Ambalajlar, faturalar ve telefonlar da sızdırır: eczane fişleri, teslimat kutuları, reçete poşetleri, banka ya da sigorta ekstreleri, eczane mesajları ve sağlık uygulaması bildirimleri görülebilir. Çöpü çıkarırken ambalajları opak bir poşete koyun; mesaj önizlemelerini kapatın; takvimde “randevu” ya da “kargo almak” gibi nötr adlar kullanın ve sağlık uygulamalarına ortak bir aile hesabıyla girmeyin.',
                },
                {
                    type: 'p',
                    text: 'Bir ebeveyn odanızı ararsa: bunu tamamen önleyemezsiniz ama zararı sınırlayabilirsiniz. Gerekli ilaçları kilitli kutuda tutun, bulunursa ne söyleyeceğiniz ve nereye gideceğiniz konusunda bir planınız olsun ve fark edildiğinde tüm hapları üstünüzde taşıyor olmayın. İlaçları tuvalete dökmeyin. Sonrasında onları daha güvenli bir yere taşıyın ve doktorunuzla ya da güvendiğiniz biriyle iletişime geçin.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Dövülmek, tehdit edilmek ya da evden atılmak “ödemeniz gereken bedel” değildir. Bunu yaşıyorsanız güvendiğiniz bir yetişkine, öğretmene, doktora, sosyal hizmet uzmanına ya da yerel bir LGBTİ+ veya trans destek örgütüne başvurun. Acil tehlikedeyseniz yerel acil durum numarasını arayın. Bunu tek başınıza taşımayın.',
                },
            ],
        },
        {
            id: 'school',
            title: 'Sınıf arkadaşlarınız sorduğunda: az bilgi veren cümleler',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: "Okuldaki risk genellikle “bir hacker'ın sizi bulması” değildir. Dik dik bakılmak, alay edilmek ya da bir şeyi açıklamanız için baskı görmektir. Kimseye kimliğinizi kanıtlamak zorunda değilsiniz. Kullanabileceğiniz en kısa, en sıkıcı, en kolay geri alınabilir cümleyi kullanın ve sohbeti başka yöne çevirin.",
                },
                {
                    type: 'p',
                    text: 'Yaygın bir zarar azaltma yolu, hedef alınma olasılığı daha yüksek bir etiket olan “trans” yerine “tarz”, “cinsel yönelim” ya da “hâlâ keşfediyorum” demektir. Örneğin:',
                },
                {
                    type: 'ul',
                    items: [
                        '“Ben femboyum. Sadece kız kıyafetleri giymeyi seviyorum, bence tatlı. İlk kez deniyorum.”',
                        '“Panseksüelim. Cinsiyete değil insana ilgi duyuyorum. Kıyafetler sadece tarzım.”',
                        '“Hâlâ anlamaya çalışıyorum. Kendimi bir etikete kilitlemek istemiyorum.”',
                        '“Sadece kişisel bir ilgi. Kimseyi etkilemiyor.”',
                        '“Bu konuyu konuşmamayı tercih ederim. Başka bir şeyden bahsedelim.”',
                        'Trans erkek: değişimi “Erkek fatmayım, biraz androjen; şu sıralar biraz çocukça bir havalı görünme dönemindeyim, bence havalı duruyor” diye anlatın. Yalnızca kıyafet ve tarzdan bahsetin; hormon, ameliyat, kulüp ya da “katıldığım bir örgüt” uydurmayın.',
                        "Trans kız: değişimi “Anime ve cosplay'e merak sardım, kadın kostümlerini deniyorum” diye anlatın. Yalnızca hobiden bahsetin; cosplay fotoğrafı paylaşmayın, yüz yüze etkinliklere kaydolmayın, bir yarışma ya da kulüp uydurmayın.",
                    ],
                },
                {
                    type: 'p',
                    text: 'Bunun bazı yerlerde neden daha güvenli olabileceği: “kız kıyafetleri giymek” ya da “cinsel yönelim” “kişisel tarz” veya “geçici bir dönem” olarak görülebilirken, “trans” daha güçlü bir tepkiyi tetikleyebilir. Ama evrensel bir kalkan değildir. Femboylar ve panseksüel insanlar da homofobi ve transfobinin hedefi olur; karşınızdaki sizin trans olduğunuza zaten karar verdiyse farklı bir etiket işe yaramayabilir.',
                },
                {
                    type: 'p',
                    text: 'Nasıl kullanılır: kısa, rahat ve az ayrıntılı tutun. Bir cümleden sonra konuyu değiştirin. Karmaşık bir geçmiş uydurmayın; her okul, şehir ve zaman çizelgesi dağılabilecek bir şey daha demektir. Kendinizi korumak için diğer trans insanları küçümsemeyin. “Ben onlardan değilim” başkalarını incitir ve sizi daha da yalnız bırakır.',
                },
                {
                    type: 'p',
                    text: 'Trans erkekler ve trans kızlar daha belirli bir “okul hikâyesi” de ödünç alabilir: trans bir erkek değişimi “erkek fatma, androjen, son zamanlarda biraz çocukça havalı görünme merakı” diye; trans bir kız “anime ve cosplay meraklısı, kadın kostümleri deniyor” diye anlatabilir. Bu, trans erkeklerin erkek fatma olması ya da trans kızların cosplay sevmesi gerektiği anlamına gelmez; yalnızca bazı okullarda maliyeti düşük bir kalkandır ve herkese uymaz.',
                },
                {
                    type: 'ul',
                    items: [
                        'Yalnızca neden böyle giyindiğinizi ya da son zamanlarda neden değiştiğinizi açıklayın; bedeninizi, tıbbi bakımınızı, belgelerinizi, adınızı ve zamirlerinizi ya da ilişkilerinizi değil. Hormon, ameliyat, kulüp, yarışma ya da “katıldığım bir örgüt” uydurmayın.',
                        '“Geç gelen havalı görünme dönemi” bir şakadır, teşhis değil; öğretmenlerin davranış sorunun olduğunu düşünmesine ve daha çok dikkat çekmenize yol açabilir. Abartmayın. Bazı okullarda bu “ruhsal bir sorun” olarak görülür ve sınıf öğretmenini, ailenizi ya da okul rehber öğretmenini işin içine katar; zaten gözetim altındaysanız bunu kullanmayın.',
                        "Cosplay fotoğrafları, hesapları ve yüz yüze etkinlikler bağlantı kurulabilir izler bırakır; özenli cosplay fotoğraf setleri paylaşmayın, büyük etkinliklere gitmeyin ya da karakteri sürdürmek için borç alıp aksesuar almayın. Bazı okullar cosplay'i “uygunsuz kıyafet” ya da “okulu ciddiye almamak” olarak görür, disiplin puanı verebilir ya da ailenize haber verebilir; önce okul kurallarını ve öğretmenin tutumunu kontrol edin.",
                        'Bu iki cümle yalnızca sınıf arkadaşlarınızın gelişigüzel soruları içindir; öğretmenlere, ailenize, doktorlara ya da polise karşı karakter kullanmayın. “Bunu konuşmak istemiyorum” deyin ya da güvendiğiniz bir yetişkin bulun.',
                        'Bir çıkış cümlesi hazır tutun: “Sadece eğlence olsun diye deniyordum; bir süre sonra değiştirebilirim.” Böylece ileride tarzınızdaki bir değişikliği açıklamak zorunda kalmazsınız.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Trans kızlar için: cosplay cümlesini kullanmak sizde bir sorun olduğunu kabul etmek değildir ve kendini küçük düşürmek de değildir; yalnızca konuyu “trans mısın” sorusundan “anime hayranı mısın” sorusuna kaydırır. Bazı okullar bunu gerçekten yalnızca “uygunsuz kıyafet”, “kötü tavır” ya da “okulu ciddiye almamak” olarak görür ve kadın kıyafetlerine el koyabilir, ama yalnızca bu sözden ilaç kullandığınızı çıkarmaz. Yine de “en kötü ihtimalle el koyarlar” bir garanti değildir: bedeniniz gözle görülür biçimde değiştiyse, biri sizi şikâyet ederse ya da aileniz zaten şüpheleniyorsa okul yine de çantanızı, telefonunuzu ya da ilaçlarınızı arayabilir veya sağlık muayenesi isteyebilir.',
                },
                {
                    type: 'p',
                    text: 'Trans erkekler için: “havalı görünmeye meraklı erkek fatma” kılıfı bazen bazı erkek gruplarıyla sıradan bir yakınlık sağlayabilir: omzunuza kol atılması, “kardeşim” denmesi, birlikte top oynamak. Bu gerçek bir tampon olabilir ama güvenliğin kanıtı değildir; sizi yalnızca “erkeklerden biri” sandıkları için kabul ediyorlarsa şüphelendikleri anda size dönebilirler. Bu konumu korumak için yüksek riskli durumlara (yatılı kalmak, tuvaletler, beden muayeneleri) girmeyin ve “kardeşim denmesini” geçmeniz gereken bir sınav saymayın. Bu tür bir yakınlık sizi rahatsız ediyorsa uzaklaşın; “erkek gibi davranmak” için dokunulmaya katlanmak zorunda değilsiniz.',
                },
                {
                    type: 'p',
                    text: 'Biri ısrarla “Trans mısın?” diye sorarsa: “Hâlâ düşünüyorum ve şu an konuşmak istemiyorum” ya da “Neden soruyorsun?” Alay etmeye, etrafınızı sarmaya ya da el kaldırmaya başlarlarsa tartışmayın. Oradan ayrılın, öğretmenlerin, kameraların ya da başka öğrencilerin olduğu bir yere gidin ve güvendiğiniz birini bulun.',
                },
                {
                    type: 'p',
                    text: 'Bir öğretmen “Neden normal giyinemiyorsun?” derse: derste toplumsal cinsiyet kuramı tartışmak zorunda değilsiniz. “Bana doğru gelen şekilde giyiniyorum ve derse engel olmuyor” demek yeterli; sonra derse dönün. Bir öğretmen sizi aşağılar ya da cezalandırırsa zamanı, yeri ve tam sözleri kaydedin ve güvenli bir ebeveyne ya da veliye, okul rehber öğretmenine veya yerel eğitim müdürlüğüne bildirin.',
                },
                {
                    type: 'p',
                    text: 'Açılmak tek seferlik bir sınav değildir. Bugün “keşfediyorum”, yarın “bunu konuşmak istemiyorum” diyebilirsiniz. Bu bir çelişki değildir. Etiketler sizin araçlarınızdır, bir sorgunun cevapları değil.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Daha güvenli göründüğü için kendinizi femboy etiketini kabul etmeye zorlamayın ve belirli bir gerçek kişiymiş gibi davranmayın. “Femboy dersem daha az dayak yerim” diye düşünseniz bile dövülmek yine de şiddettir, ödemeniz gereken bir bedel değil. Ortam tehlikeliyse oradan ayrılmayı ve yardım almayı önceleyin. Karşınızdaki sizin trans olduğunuza zaten karar verdiyse farklı bir etiket işe yaramayabilir; bu durumda da ayrılmayı ve güvendiğiniz birini bulmayı önceleyin ve bunu kanıtlamak için karakteri tırmandırmaya devam etmeyin.',
                },
            ],
        },
        {
            id: 'medical',
            title: 'Okul sağlık taramaları ve tıbbi gizlilik: kendinizi kusturmayın',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Okul sağlık taramaları yere göre değişir. Yaygın olanlar boy ve kilo, tansiyon, görme, omurga ve kalp ile akciğer dinlemesidir; bazı yerlerde kan da alınır. İlaçlarınızın, enjeksiyon izlerinin, göğüs bağlamanın ya da bedeninizdeki değişikliklerin ortaya çıkmasından endişeleniyorsanız önceden sorun: neye bakılacak, kim yapacak, sonuçları kim görecek, doktorla baş başa konuşabilir misiniz ve ayrı bir muayene ya da güvendiğiniz bir yetişkinin eşlik etmesi ayarlanabilir mi. Pek çok okul gizlilik düzenlemelerine izin verir ama kurallar yaşadığınız yere bağlıdır; var olduklarını da yok olduklarını da varsaymayın.',
                },
                {
                    type: 'p',
                    text: 'Daha güvenli bir yol, güvendiğiniz bir doktora, okul hemşiresine, sosyal hizmet uzmanına ya da yerel bir LGBTİ+ veya trans destek örgütüne yerel kuralları sormaktır. Uygunsa bir sağlık çalışanından yalnızca ayrı bir değerlendirmeye ihtiyacınız olduğunu ya da grup içinde muayene edilmemeniz gerektiğini belirten bir yazı isteyin. Tıbbi kayıtları, reçeteleri ya da bir ebeveynin imzasını taklit etmeyin; sahtecilik çok daha büyük hukuki ve ailevi riskler doğurur.',
                },
                {
                    type: 'p',
                    text: 'Yalnızca gerginseniz ya da gerçekten kendinizi iyi hissetmiyorsanız: bir öğretmene ya da okul hemşiresine “Biraz başım dönüyor, oturmam gerek” deyin. Oturun, yavaş yavaş su için, bisiklete binmeyin ya da araba kullanmayın ve güvendiğiniz birine haber vermelerini isteyin. Gerçek bir belirti hakkında doğruyu söylemek, sizi hastaneye gönderebilecek ya da ailenizin aranmasına yol açabilecek bir hikâye uydurmaktan çok daha kontrol edilebilirdir.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Yüksek riskli davranış uyarısı: sağlık taramasından kaçmak için kendinizi kusturmayın, kusturucu ilaç kullanmayın, boğazınızı uyarmayın, idrarınızı tutmayın, susuz kalmayın, kendi başınıza ilaç almayın ya da bayılmış numarası yapmayın. Kendini kusturmak aspirasyona, boğulmaya, yemek borusu yırtılmalarına, elektrolit dengesizliğine, kalp ritmi sorunlarına ve diş aşınmasına yol açabilir. Kustuktan hemen sonra uzanıp uyumak özellikle tehlikelidir, çünkü uykuda kusmuğunuzla boğulabilirsiniz. “Kustum, demek ki iyiyim”i bir güvenlik testi olarak kullanmayın.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Zaten kustuysanız: ağzınızı çalkalayın, dik ya da yan yatın, yudum yudum su için ve güvendiğiniz bir yetişkine söyleyin. Tekrarlayan kusma, göğüs ya da karın ağrısı, kan kusma, ayakta durmayı zorlaştıran baş dönmesi ya da bilinç bulanıklığı varsa acilen tıbbi yardım alın. Hemen tek başınıza uyumayın ve bir kez “işe yaradı” diye tekrarlamayın.',
                },
                {
                    type: 'p',
                    text: 'Sağlık taraması “her şeye uymak” ile “her şeyden kaçmak” arasında bir seçim değildir. O ortamda belirli bir maddeyi reddedip doktorla baş başa konuşmak isteyebilir ya da güvendiğiniz bir yetişkinin yanınızda olmasını isteyebilirsiniz. Asıl tehlike, tek bir muayeneyi atlatmak için kendinize zarar vermektir. Hiçbir muayene sonucu aspirasyona, yemek borusu hasarına ya da kalp ritmi sorununa değmez.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Bir okul toplu soyunmaya zorlarsa, sizi aşağılarsa ya da tıbbi bilgilerinizi açıklarsa zamanı, yeri, orada bulunanları ve tam sözleri kaydedin ve güvendiğiniz bir veliye, doktora, okul rehber öğretmenine, yerel eğitim müdürlüğüne ya da hukuki yardım kuruluşuna bildirin. Bununla tek başınıza yüzleşmeyin.',
                },
            ],
        },
        {
            id: 'psychiatry',
            title: 'Psikiyatri, “transseksüalizm” tanısı ve “rapor”: bedeni yeniden kurmak tek bir commit değildir',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: '“Transseksüalizm” bazı bölgelerde ve eski tanı sistemlerinde kullanılan bir terimdir; adlar, ölçütler ve süreçler yere göre değişir. Bu bölüm bir öz tanı aracı değildir ve bir sağlık çalışanının değerlendirmesinin yerini tutmaz. Yalnızca tek bir şeyi ele alır: bir tanıya, sevke ya da rapora ihtiyacınız olduğunda kapı bekçiliğinin nasıl işleyebileceğini ve sistemin gecikmesini “yeterince trans değilim” diye yanlış anlamaktan nasıl kaçınacağını.',
                },
                {
                    type: 'p',
                    text: "Önce şunu bilin: psikiyatri yalnızca “rapor almak” için değildir ve yalnızca kriz içindeki insanlar için de değildir. Süregiden çökkünlük, kaygı, uykusuzluk, iştah değişiklikleri, ders çalışamamak ya da çalışamamak, kendine zarar verme ya da intihar düşünceleri ve madde kullanım sorunları profesyonel yardımı hak eder. Aynı anda hem ruh sağlığı desteğine hem de HRT'ye veya ameliyata ihtiyacınız olabilir; depresyonu tedavi etmek cinsiyet uyumsuzluğunu ortadan kaldırmaz ve depresyonu saklamak başvuruyu kolaylaştırmaz.",
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Tekrarlayan intihar düşünceleriniz, bir planınız ya da kendine zarar verme dürtüleriniz varsa: bu her türlü rapordan önce gelir. Yerel acil servislere ya da bir kriz hattına başvurun, acile gidin, güvendiğiniz bir yetişkine söyleyin ve yalnız kalmamaya çalışın. “Kaydınızı temiz tutmak” için saklamayın; değerlendirme sırasında ağır belirtileri saklamak, en çok risk altında olduğunuz anda sizi yardımsız bırakabilir.',
                },
                {
                    type: 'p',
                    text: "Yapısal sorun: bazı yerlerde muhafazakâr bir psikiyatrist erteleyebilir, reddedebilir ya da sürekli daha fazla belge isteyerek HRT'yi veya cerrahi sevki engelleyebilir. Bu sizin “gerçekten trans olmadığınızın” kanıtı değildir ve sizin suçunuz da değildir. Yapabilecekleriniz: hangi tanının ve belgelerin gerektiğini (gözlem süresi, gerçek yaşam deneyimi, aile onayı vb.), yerelde bilgilendirilmiş onam ya da toplum sağlığı hizmetleri olup olmadığını ve kayıtlarınızın kopyalarını alıp alamayacağınızı önceden sorun. Reddedilirseniz gerekçeyi yazılı isteyin, neyin eksik olduğunu sorun ve trans dostu bir sağlık çalışanı ya da yerel bir destek kuruluşu arayın. İkinci görüş almak makuldür; kayıtları, tanıları ya da imzaları taklit etmek değildir.",
                },
                {
                    type: 'p',
                    text: 'Şu anda süregiden, belirgin bir depresyonunuz, kaygınız ya da işlev kaybınız yoksa ve acilen bir tanıya veya rapora ihtiyacınız yoksa, yalnızca transseksüalizm tanısını “toplamak” için özel olarak psikiyatriye gitmeniz gerekmez. Ama seçtiğiniz yol bunu gerektiriyorsa, onu bir kimlik sınavı değil, hazırlanılacak bir belge kapısı olarak görün. Bir sağlık çalışanını memnun etmek için hikâye uydurmayın ve “dengeli” görünmek için gerçek sıkıntınızı inkâr etmeyin.',
                },
                {
                    type: 'p',
                    text: 'Gizlilik: psikiyatrik kayıtlar, tanılar ve sevk yazıları hassastır. Bunları kimin görebileceğini, ailenize, okulunuza ya da işvereninizle paylaşılıp paylaşılmayacağını, kopyalarını alıp alamayacağınızı ve güvenli bir kanaldan iletişim kurup kuramayacağınızı sorun. Kurallar yere göre çok değişir; gizlilik olduğunu da paylaşılacağını da varsaymayın.',
                },
                {
                    type: 'p',
                    text: 'Yaş da kuralları değiştirir: reşit olmayanlar genellikle bir velinin onayına ya da eşliğine ihtiyaç duyar, yetişkinlerin ise genellikle daha fazla özerkliği vardır ama bu çok değişir. Önceden sorun; bir ebeveynin imzasını taklit etmeyin ya da veli gibi davranmayın. Aileniz destekçi değilse bir doktora, sosyal hizmet uzmanına ya da destek kuruluşuna başka yasal yollar olup olmadığını sorun.',
                },
                {
                    type: 'p',
                    text: "GitHub'ı biliyorsanız süreci şöyle düşünebilirsiniz: Issue “değişmek istiyorum”durun, PR HRT ya da ameliyat başvurusudur, inceleme psikiyatrik değerlendirmedir ve commit bedeni yeniden kurmaktır. Gerçeklik bir depodan çok daha karışıktır: inceleyen kişi onay düğmesine hiç basmayabilir ve PR'ınıza yıllarca needs-info etiketi koyabilir. Süreçle dalga geçebilirsiniz ama merge almak için tek güvenlik testini silmeyin: intihar düşüncelerini, göğüs ağrısını ya da bayılmayı, yani gerçekten tehlikeli olanları saklamayın. Beden force push ile düzeltilebilecek bir depo değildir ve pek çok değişiklik geri alınamaz.",
                },
                {
                    type: 'p',
                    text: 'Reddedilirseniz: gerekçeyi yazılı isteyin, eksik olanın tanı mı, gözlem süresi mi, aile onayı mı yoksa başka bir şey mi olduğunu sorun, kopyaları saklayın ve başka bir sağlık çalışanı ya da kurum arayın veya bir trans destek örgütüne yerel yolları sorun. Gerekirse itiraz edin. Bir ret kimliğiniz hakkında bir hüküm değildir ve kesinlikle kendinize zarar vererek “kanıtlamanız” gereken bir şey değildir.',
                },
                {
                    type: 'p',
                    text: 'Son olarak: bu bölüm deneyim ve sistemde yol bulma rehberidir, tıbbi tavsiye değil. Belirli tanı ölçütleri, hormon ve ameliyat endikasyonları ve yasal belge gereklilikleri yerel sağlık çalışanları, kılavuzlar ve yasalarca belirlenir.',
                },
            ],
        },
        {
            id: 'emergency',
            title: 'Acil durum planı: bir şeyler ters gittiğinde ne yapmalı',
            level: 'basic',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Bir şey olmadan önce temelleri hazırlayın: önemli hesapların bir listesi, kurtarma kodları, acil durum kişileri, yedek bir cihaz, biraz nakit ve gerekli ilaçlar. Evi altüst etmeye başladığınız anı beklemeyin.',
                        'Gerçekten geri yüklenebilen yedekler alın: önemli verilerin en az üç kopyasını iki farklı ortamda tutun, bir kopyayı şifreleyip çevrimdışı ya da başka bir yerde saklayın. Bulut eşitleme yedek değildir, çünkü yanlış silmeler ve zararlı yazılımlar da eşitlenir; ara sıra gerçekten geri yüklemeyi deneyin.',
                        "Hesabınızın çalındığından şüpheleniyorsanız: temiz bir cihazdan parolanızı değiştirin, bütün oturumlardan çıkın, 2FA'yı ve kurtarma yöntemlerini kontrol edin ya da sıfırlayın; e-posta yönlendirme kurallarını, filtreleri, kurtarma e-postasını ve telefonunu, bağlı uygulamaları ve uygulama parolalarını da inceleyin. Geçiş anahtarını ya da kimlik doğrulama uygulamasını açın, kişilerinizi hesabınızdan gelen mesajlara güvenmemeleri konusunda uyarın, aynı parolayı kullanan diğer hesapları kontrol edin; telefon numaranız ya da SIM'iniz ele geçirilmiş olabilecekse operatörünüzden numara taşıma kilidi ya da yeni SIM isteyin.",
                        'Kimliğinizin ortaya çıkarıldığından şüpheleniyorsanız: ne kadarının sızdığını değerlendirin, yeni paylaşımlara ara verin, herkese açık profilinizi en aza indirin, işin içine çekilebilecek kişileri uyarın ve gerekirse kullanıcı adınızı ve profil resminizi değiştirin.',
                        'Cihazınızın ele geçirildiğinden şüpheleniyorsanız: ağ bağlantısını kesin, kanıtları saklayın ve temiz bir cihazdan parolaları değiştirip oturumları kapatın. Şüpheli cihazda hassas hesaplara giriş yapmayın. Cihaza güvenemiyorsanız yalnızca gerekli verileri yedekleyin, sistemi resmi kurulum ortamıyla yeniden kurun ya da fabrika ayarlarına döndürün, yalnızca temiz verileri geri yükleyin ve risk yüksekse cihazı değiştirin. Casus yazılım (stalkerware), bilinmeyen yapılandırma profilleri, erişilebilirlik izinleri ve paylaşılan konum ya da aile paylaşımı hesaplarını kontrol edin.',
                        'Taciz ediliyor ya da tehdit ediliyorsanız: ekran görüntüsü alın, kaydedin ve hesap kimliklerini ve bir zaman çizelgesini not edin. Tek başınıza buluşmayın. Güvendiğiniz birine söyleyin. Gerektiğinde polise ya da hukuki yardım kuruluşuna başvurun.',
                        'Ruhsal olarak: ifşa edildikten ya da hedef alındıktan sonra düşülmesi en kolay tuzak kendini suçlamaktır. Bu sizin suçunuz değil. Önce uyuyun, yiyin ve temel güvenliğinizi sağlayın; teknik sorunlarla sonra ilgilenin.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Bunu tek başınıza taşımak zorunda değilsiniz. Güvenli bir kanaldan güvendiğiniz bir yöneticiye, arkadaşa ya da destek kuruluşuna ulaşın. Fiziksel güvenlik söz konusuysa önce yerel kolluk kuvvetlerine ya da profesyonel kurtarma ekiplerine başvurun.',
                },
            ],
        },
        {
            id: 'body-safety',
            title: 'Fiziksel güvenlik: dövülüyorsanız önce uzaklaşın, ikna etmeye çalışmayın',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Bir aile üyesi, sınıf arkadaşı ya da partner size vuruyorsa, en önemli şey kazanmak değil, yaralanmayı azaltmak ve oradan çıkmaktır. Biri şiddete başvurduktan sonra ikna etmeye çalışmak, yalvarmak ya da tehdit etmek bunu tırmandırabilir. “Bunu bir daha yaparsan polisi ararım” özellikle tehlikelidir: polisi aramak bir eylemdir, bir replik değil.',
                },
                {
                    type: 'ul',
                    items: [
                        'Önce çıkışı bulun: kapı nerede, önünü kim kesiyor, etrafından dolaşabilir misiniz? Sırtınızı kapıya dönmeyin ve mutfakta, balkonda ya da merdivenin tepesinde köşeye sıkışmaya izin vermeyin.',
                        'Başınızı ve boynunuzu koruyun: çenenizi göğsünüze çekin, enseniz ile kulaklarınızı kapatın; yapabiliyorsanız alçalın ki başınızın vurulabilecek alanı küçülsün.',
                        'Bir silaha uzanmayın, peşinden gitmeyin ve “onu döverek susturmaya” çalışmayın. Aranızda mesafe olunca uzaklaşın.',
                        'İnsanlara, kameralara ve yetişkinlere doğru koşun: bir dükkân, bir güvenlik kulübesi, bir sınıf, bir karakol. Çıkmaz sokaklara, şantiyelere ya da ıssız merdiven boşluklarına koşmayın.',
                        'Kaçamıyorsanız: aranıza bir sandalye, çanta ya da battaniye koyun ve yardım için bağırmaya devam edin. Karşınızdaki durursa kıpırdamayın, çıkışı gözleyin ve yalnızca güvenli olduğunda hareket edin; aniden kalkıp peşine düşmeyin.',
                        'Sonrasında: önce olay yerinden ayrılın, güvendiğiniz birini bulun, yaralarınızın fotoğrafını çekin ya da kaydını tutun ve hastaneye gidin. Yeniden dövülebilecekseniz eve tek başınıza gitmeyin.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Ortamınızda dövülmek tek seferlik değilse, kondisyon da güvenliğin bir parçasıdır. Sprintler patlayıcı hız kazandırır; hafif koşu dayanıklılık kazandırır. Amaç bir kavgayı kazanmak değil, mesafe yaratmak ve insanların size yardım edebileceği bir yere ulaşmaktır. Gerçekten koşmanız gerekirse: önce aradaki farkı açmak için 20–40 metre son hızla koşun, sonra sürdürebileceğiniz bir tempoya geçin. Hafif bir koşuyla başlamayın ve yeniden dövülebileceğiniz bir eve koşarak geri dönmeyin.',
                },
                {
                    type: 'ul',
                    items: [
                        'Sprintler: haftada iki kez, 20–40 m × 4–6 tekrar; tekrarlar arasında başlangıç noktasına yürüyerek dönün ve tamamen dinlenin; bunu her gün yapmayın.',
                        'Hafif koşular: haftada 2–3 kez, konuşabileceğiniz bir tempoda 20–30 dakika; yavaş yavaş 40 dakikaya çıkarın.',
                        'Temel kuvvet: squat, lunge, baldır kaldırma, plank; her biri 2–3 set.',
                        'Önce 5–10 dakika ısının. Astımınız, bir kalp rahatsızlığınız ya da eklem sakatlığınız varsa önce bir doktora danışın. Issız ya da tehlikeli güzergâhlarda antrenman yapmayın ve yığılana kadar çalışmayın.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Antrenman kaçmak içindir, kavga etmek için değil. “Kavgayı bitiren tek hamle” çalışmayın ve karşınızdakine meydan okumayın. Korkmadığınızı kanıtlamak zorunda değilsiniz.',
                },
                {
                    type: 'p',
                    text: 'Açıldığınız için, kimliğiniz yüzünden, ilaç yüzünden ya da “düzeltilmeyi” reddettiğiniz için dövülüyorsanız: bu sizin suçunuz değil ve “yeterince dikkatli olmadığınız” için de değil. Mümkün olan en kısa sürede bir güvenlik planı yapın: kimlik belgeleri, ilaçlar, para, yedek bir telefon, güvendiğiniz yetişkinlerin telefon numaraları ve geçici olarak kalabileceğiniz bir yer.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: '“Polisi ararım”ı tehdit olarak söylemeyin. Karşınızdaki zaten öfkeliyse o cümle hemen daha sert dövülmenize yol açabilir. Gerçekten arayacaksanız güvenli bir yerden arayın ya da başka birinden sizin yerine aramasını isteyin.',
                },
                {
                    type: 'p',
                    text: 'Zaten yaralandıysanız ve baş dönmesi, kusma, bulanık görme, kulaktan ya da burundan kanama, göğüs ağrısı, nefes darlığı, bilinç bulanıklığı ya da geçmeyen karın ağrısı fark ederseniz hemen tıbbi yardım alın; tek başınıza uyumayın.',
                },
            ],
        },
        {
            id: 'advanced-overview',
            title: 'Yüksek riskli durumlar için genel ilkeler',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Aşağıdakiler ilkelerdir, adım adım bir kılavuz değil. Sistemli olarak hedef alınıyorsanız, takip ediliyorsanız ya da fiziksel tehlike altındaysanız önce profesyonel kuruluşlara ve hukuki yardıma başvurun; tek başınıza hareket etmeyin.',
                },
                {
                    type: 'ul',
                    items: [
                        'Kimliği ve cihazı ayırın: hassas etkinlikler için farklı bir cihaz, hesap ve ağ kullanın ve iki tarafı birbirine bağlayan iz bırakmayın.',
                        'Bilgiyi yalnızca gerektiği kadar verin: amaç için gereken en azını sağlayın. “Önce gizliliğini teslim et, sonra yardım ederim” türünden her isteği reddedin.',
                        'Bölmelere ayırın: gerçek kimliğinizi, topluluk kimliğinizi, paranızı ve sosyal çevrenizi ayrı tutun. Bir bölme sızarsa su ötekilere ulaşmasın.',
                        'Ele geçirildiğini varsayın: bir parolayı değiştirip işi bitmiş saymayın. Dört hattı ayrı ayrı kontrol edin: hesaplar, cihazlar, ağ ve para.',
                        'Önce kanıtı saklayın: tehdit edildiğinde ekran görüntülerini, sohbet kayıtlarını, e-posta başlıklarını ve transfer kayıtlarını kaydedin, şifreli olarak yedekleyin ve gerekirse bir zaman çizelgesi çıkarın.',
                        'Ruhsal destek alın: ifşa edildikten ya da hedef alındıktan sonra en yaygın tuzak kendine saldırmaktır. Erkenden güvendiğiniz birine ulaşın.',
                        'Acil durumlara hazırlanın: kimlik belgelerinize, ilaçlara ve paraya nasıl ulaşacağınıza önceden karar verin ki bir krizde hızlı hareket edebilesiniz.',
                        'Seyahat ve sınır geçişleri: yalnızca ihtiyacınız olan cihazları ve hesapları götürün, yola çıkmadan önce yedek alın ve hassas verilerden çıkış yapın ya da onları kaldırın, güçlü bir kilit parolası ve tam disk şifrelemesi kullanın ve kontrollerden önce cihazları tamamen kapatın. Sınır görevlileri yerel yasalara göre cihazları arayabilir ya da el koyabilir; kibar olun, yalan söylemeyin ve kilidi açmayı reddetmenin el koyma, gecikme veya ülkeye girişin reddine yol açabileceğini bilin; kilidi açıp açmamaya karar vermeden önce hukuki danışmanlık alın.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Kolluk kuvvetleriyle muhatap olurken: yalan söylemeyin, az konuşun ve avukat isteyin. Yalan söylememek size fazladan bir şeye mal olmaz; uydurmak ise her şeye mal olabilir. Bu rehber asla belge sahteciliğini, yetkili taklidi yapmayı ya da yasal süreçleri engellemeyi önermez.',
                },
            ],
        },
        {
            id: 'advanced-targeted',
            title: 'Sistemli olarak hedef alındığında',
            level: 'advanced',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Onlarla doğrudan yüzleşmeyin. Bir takipçiyle tek başınıza buluşmayın, “karşı hack” yapmayın ve herkesin önünde kavga ayarlamayın. Fiziksel güvenlik önce gelir.',
                        'Düzeni bozun. Okul ya da iş yolunuzu, programınızı ve düzenli gittiğiniz yerleri değiştirin. Sosyal medyada konumunuzu anlık paylaşmayın.',
                        'Yakın çevrenizi koruyun. Ailenize ve arkadaşlarınıza bilgilerinizi yabancılara vermemelerini söyleyin. Yalnızca güvendiğiniz kişilerin bildiği bir parola kelime belirleyin.',
                        'Dijital ayak izini temizleyin: eski hesaplar, eski gönderiler, eski e-posta adresleri, eski telefon numaraları. Silebildiğinizi silin; silemediğinizin görünürlüğünü azaltın.',
                        "Cihazlarınızı inceleyin. Olağandışı pil tüketimine, ısınmaya, veri kullanımına, bilinmeyen uygulamalara, yapılandırma profillerine, olağandışı erişilebilirlik veya bildirim izinlerine dikkat edin. Hesabınızdaki cihaz bulma, aile paylaşımı, konum paylaşımı ve oturum açılmış cihazları da kontrol edin; Apple'ın Güvenlik Kontrolü'nü ya da Google'ın güvenlik kontrolünü kullanın ve gerekirse güvendiğiniz bir uzmana kontrol ettirin.",
                        'Dışarıdan destek bulun: hukuki yardım, sosyal hizmetler, ruh sağlığı desteği, yerel LGBTİ+ ya da trans destek örgütleri. Bunu tek başınıza taşımayın.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Yasa dışı yollarla “ateşe ateşle karşılık verme” ya da karşılık vermek için kimlik uydurmayın. Bu sizi daha büyük bir riske sokar ve gerçekten yardıma ihtiyacı olan insanlara inanılmasını zorlaştırır.',
                },
            ],
        },
        {
            id: 'transmasc',
            title: 'Trans erkekler: gözden kaçan diğer yarı',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Bu rehber başlangıçta trans kadınlara ağırlık veriyordu; trans erkeklerin ihtiyaçları yalnızca “tersi” değildir. Trans erkekler sağlık sisteminde gözden kaçabilir, “yeterince trans değil” diye görülebilir ya da yanlış teşhis alabilir ve göğüs bağlama, testosteron, jinekolojik bakım ve gebelik riski konusunda bambaşka sorunlarla karşılaşabilir.',
                },
                {
                    type: 'ul',
                    items: [
                        'Göğüs bağlama: bedeninize uygun bir binder kullanın, elastik bandaj ya da bant değil. İlk seferde 2–4 saatle başlayın ve günde 8–12 saati aşmayın. Uyurken, spor yaparken ya da yüzerken takmayın. Göğüs ağrısı, nefes darlığı, kaburga ağrısı ya da ciltte yara olursa hemen bırakın. Bir beden muayenesi ya da göğüs röntgeni çıkarmanızı gerektirebilir; önceden sorun.',
                        'Packing ve STP: önce hijyen, yani düzenli temizleyin ve paylaşmayın. Rahatsız ya da zahmetliyse packing yapmak zorunda değilsiniz; geçmek bir zorunluluk değildir.',
                        'Testosteron: yalnızca düzenli tıbbi bakım yoluyla. Ses, vücut kılları, kaslar, adet, klitoris, kan yağları ve hematokrit değişir; düzenli takip gerekir. Dozu kendi başınıza artırmayın ya da kaynağı belirsiz ilaç kullanmayın.',
                        'Doğurganlık ve gebelik: testosteron doğum kontrol yöntemi değildir; trans erkekler yine de hamile kalabilir. Doğum kontrolüne, doğurganlığın korunmasına ya da jinekolojik bakıma ihtiyacınız varsa ihtiyaçlarınızı ve bedeninizi doktora açıkça anlatın.',
                        'Jinekolojik bakım: smear ve HPV testleri, cinsel yolla bulaşan enfeksiyon testleri ve meme ile pelvik muayeneler trans dostu bir doktorla ayarlanabilir. Adınızı ve bedeniniz için kullandığınız sözcükleri önceden açıklayabilirsiniz; gerginseniz yanınızda birini götürün.',
                        'Adet baskılama: bir doktorla konuşun; kaynağı belirsiz hormonlar, bitkisel çözümler ya da aşırı diyetler kullanmayın.',
                        'Ses, saç ve sakal: ses eğitiminin, saç kesimlerinin ve minoksidilin her birinin kendi riskleri vardır; minoksidil kediler için zehirlidir, bu yüzden kullanmadan önce kontrol edin; kanıtlanmamış yöntemler kullanmayın.',
                        'Tuvaletler ve güzergâhlar: yerel yasaları ve çevrenizi kontrol edin; daha güvenli güzergâhlar seçin ve mümkünse biriyle gidin; durdurulursanız kimseyle yüzleşmeyin, oradan ayrılın.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Trans erkekler çoğu zaman “görünmezdir”: insanlar sizi trans erkek olarak algılamayabilir ya da “sadece erkek fatma” sanabilir. Bu bir örtü olabilir ama yalnızlaştırıcı da olabilir. Okulda soran olursa “erkek fatma, androjen tarz”ı kalkan olarak kullanabilirsiniz; bu kıyafeti açıklar, bedeninizi ya da tıbbi bakımınızı değil. Belirli cümleler için “Sınıf arkadaşlarınız sorduğunda” bölümüne bakın. Topluluk bulun, sizden önce bu yoldan geçmiş trans erkekler bulun ve trans dostu doktorlar bulun; her soruyu içinize atıp tek başınıza taşımayın.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: '“Daha iyi geçmek” için tehlikeli şeyler yapmayın: aşırı göğüs bağlama, iğne paylaşmak, karaborsa testosteron, aşırı diyet ya da egzersiz veya göğsünüzü bantlamak. Bunlar kalıcı zarara yol açabilir.',
                },
                {
                    type: 'p',
                    text: 'Hem trans erkek hem de reşit değilseniz: tıbbi onam, aile desteği, okul kayıtları ve yasal belgeler daha karmaşık olabilir. Yerel kuruluşlara, bir avukata ya da sosyal hizmet uzmanına başvurun; belge sahteciliği yapmayın.',
                },
                {
                    type: 'p',
                    text: 'Bu bölüm tıbbi tavsiye değildir; hormonlar, ameliyatlar ve testler doktorunuza ve yerel kılavuzlara tabidir.',
                },
            ],
        },
        {
            id: 'extended-math',
            title: 'Matematik özeti: entropi, varyans, korelasyon ve karşılıklı bilgi',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Bu bölüm yalnızca “bu nicelik ne soruyor?” sorusunu yanıtlar. Hiçbir şey türetmeniz gerekmez. Bir formül göze itici geliyorsa her paragrafın ilk cümlesini okuyun ve devam edin. Bu fikirler esas olarak belirsizliği, benzerliği ve bir ilişkinin gücünü anlatmakta işe yarar.',
                },
                {
                    type: 'p',
                    text: 'Shannon entropisi bir rastgele değişkenin ne kadar belirsiz olduğunu ölçer. Adil bir madeni paranın entropisi bir bittir; her zaman aynı değeri alan bir değişkeninki sıfırdır. Entropi ne kadar yüksekse değeri tahmin etmek o kadar zordur.',
                },
                {
                    type: 'math',
                    text: 'H(X) = -\\sum_{x} p(x)\\log_2 p(x)',
                    caption: 'Shannon entropisi: olasılıklar ne kadar yayılmışsa belirsizlik o kadar fazladır.',
                },
                {
                    type: 'p',
                    text: "Anonimlik kümeleri de entropiyle anlatılabilir. Bir saldırgan N adayın eşit olasılıklı olduğunu düşünüyorsa anonimlik kümesinin entropisi log2 N'dir; aday kümesi her yarıya indiğinde bir bit kaybedilir.",
                },
                {
                    type: 'math',
                    text: 'H_{\\text{anon}} = \\log_2 N',
                    caption: 'Tekdüze anonimlik kümesi: aday ne kadar çoksa entropi o kadar fazladır.',
                },
                {
                    type: 'p',
                    text: 'Diffie-Hellman farklı bir sorunu çözer: iki taraf açık bir kanalda yalnızca ikisinin bildiği bir sır üzerinde nasıl anlaşır? Her taraf a ya da b gibi bir özel üs seçer ve g^a ya da g^b’yi yayımlar. Bu değerleri herkes görebilir ama uygun bir grupta g^{ab} hesaplanamaz. X25519, TLS, Signal ve WireGuard’ın kullandığı modern ECDH uygulamasıdır; ortak bir sır verir, tek başına kimlik doğrulama vermez. Bir sertifika ya da önceden paylaşılmış kimlik yoksa aradaki kişi iki tarafla ayrı ayrı anlaşabilir.',
                },
                {
                    type: 'math',
                    text: '(g^a)^b = (g^b)^a = g^{ab} \\pmod p',
                    caption:
                        'Diffie-Hellman: iki taraf g^a ve g^b’yi yayımlar, sonra kendi özel değeriyle yeniden üs alıp aynı g^{ab}’ye ulaşır.',
                },
                {
                    type: 'p',
                    text: 'AEAD (Authenticated Encryption with Associated Data) şifreleme ile bütünlük denetimini tek bir arayüzde birleştirir: C = AEAD(K, nonce, plaintext, aad). Tek bir anahtar hem gizlilik hem bütünlük sağlar. nonce’un yeniden kullanılması felakettir; saldırganın düz metni geri elde etmesine ya da şifreli metni taklit etmesine yol açabilir. AAD doğrulanır ama şifrelenmez; protokol başlıkları, sürüm numaraları gibi değişmemesi gereken ama gizli kalması gerekmeyen bağlamlar için uygundur.',
                },
                {
                    type: 'math',
                    text: 'C = \\operatorname{AEAD}(K, nonce, plaintext, aad)',
                    caption: 'AEAD: tek anahtar şifreler ve doğrular; nonce yinelenmemeli, AAD bağlamı bağlar.',
                },
                {
                    type: 'p',
                    text: "Karşılıklı bilgi, Y'yi bilmenin X hakkındaki belirsizliği ne kadar azalttığını ölçer. X ile Y bağımsızsa sıfırdır, Y X'i tamamen belirliyorsa X'in entropisine eşittir. Bu istatistiksel bir bağımlılıktır, nedenselliğin kanıtı değil.",
                },
                {
                    type: 'math',
                    text: 'I(X;Y) = \\sum_{x,y} p(x,y)\\log_2\\frac{p(x,y)}{p(x)p(y)}',
                    caption: 'Karşılıklı bilgi: iki değişkenin ne kadar bilgi paylaştığı.',
                },
                {
                    type: 'p',
                    text: 'Varyans, değerlerin ortalamaları etrafında ne kadar yayıldığını ölçer. Kovaryans, iki değişkenin birlikte hareket etme eğiliminde olup olmadığını ölçer. Pearson korelasyon katsayısı, -1 ile 1 aralığına normalleştirilmiş kovaryanstır.',
                },
                {
                    type: 'math',
                    text: '\\operatorname{Var}(X)=\\mathbb{E}[(X-\\mu)^2],\\qquad \\rho_{X,Y}=\\frac{\\operatorname{Cov}(X,Y)}{\\sigma_X\\sigma_Y}',
                    caption: 'Varyans, kovaryans ve Pearson korelasyon katsayısı.',
                },
                {
                    type: 'p',
                    text: 'Pearson yalnızca doğrusal ilişkileri yakalar. İki değişken doğrusal olmayan biçimde güçlü bir şekilde ilişkili olup yine de sıfıra yakın bir r değerine sahip olabilir. Korelasyon nedensellik de değildir. Trafik analizinde saldırgan çoğu zaman bir giriş akışını bir çıkış akışıyla eşleştirmek için zamanlamayı, paket boyutlarını ve yönü karşılaştırır; bu, benzerlik ve korelasyonun pratik bir uygulamasıdır.',
                },
                {
                    type: 'p',
                    text: 'Bir anonim küme de aynı dille anlatılabilir: aday kümesi S ise rastgele bir tahminin tutma olasılığı 1/|S|’dir ve bu log2|S| entropisine karşılık gelir; saldırgan L uzunluğundaki bir yol boyunca düğümlerin f oranını kontrol ediyorsa kabaca tam ele geçirme olasılığı f^L’dir. Bunlar basitleştirilmiş modellerdir. Gerçek saldırılar seçim algoritmalarına, trafik desenlerine ve yan bilgilere de bağlıdır; f^L’yi güvenlik garantisi saymayın.',
                },
                {
                    type: 'math',
                    text: 'P_{\\text{guess}} = \\frac{1}{|S|},\\qquad H = \\log_2 |S|,\\qquad P_{\\text{compromise}} \\approx f^L',
                    caption:
                        'Aynı anonim kümenin üç görünümü: tahmin olasılığı, entropi ve basitleştirilmiş yol ele geçirme tahmini.',
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: 'Formüller sihir değildir. Örneklem yanlılığı, zaman aralığı, ön işleme ve yan bilgiler sonucu değiştirebilir. “İstatistiksel olarak anlamlı” ifadesini gördüğünüzde örneklemin nereden geldiğini, hangi varsayımların yapıldığını ve başka bir açıklamanın uyup uymadığını sorun.',
                },
            ],
        },
        {
            id: 'extended-rsa',
            title: "RSA: tam sayı çarpanlarına ayırma ve Euler'in totient fonksiyonu",
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: "RSA bir asimetriye dayanır: iki büyük asal sayıyı çarpmak kolaydır ama çarpımı yeniden o asallara ayırmak zordur. Açık anahtar n modülünü içerir; özel anahtar n'nin çarpanlarını bilmeye dayanır.",
                },
                {
                    type: 'math',
                    text: 'n=pq,\\qquad \\varphi(n)=(p-1)(q-1)',
                    caption: "RSA modülü ve Euler'in totient fonksiyonu; p ve q büyük asallardır.",
                },
                {
                    type: 'p',
                    text: "Euler'in totient fonksiyonu φ(n), 1'den n'ye kadar olan ve n ile aralarında asal olan tam sayıları sayar. RSA bir açık üs e seçer ve φ(n) modülüne göre onun tersi olan özel üs d'yi hesaplar.",
                },
                {
                    type: 'math',
                    text: 'e d \\equiv 1 \\pmod{\\varphi(n)}',
                    caption: 'Açık üs ile özel üs arasındaki ilişki.',
                },
                {
                    type: 'p',
                    text: "Şifreleme ve şifre çözme modüler üs almadır. Formüller basit görünür; zor olan, p ve q olmadan n'den d'yi verimli biçimde hesaplayamamaktır.",
                },
                {
                    type: 'math',
                    text: 'c \\equiv m^e \\pmod n,\\qquad m \\equiv c^d \\pmod n',
                    caption: 'Ders kitabı RSA şifrelemesi ve şifre çözmesi; gerçek sistemler dolgu eklemelidir.',
                },
                {
                    type: 'p',
                    text: "Hesabın işlemesinin bir nedeni Euler teoremidir: a ile n aralarında asalsa, a'nın φ(n). kuvveti n modülüne göre 1'e denktir.",
                },
                {
                    type: 'math',
                    text: 'a^{\\varphi(n)} \\equiv 1 \\pmod n \\quad (\\gcd(a,n)=1)',
                    caption: 'Euler teoremi.',
                },
                {
                    type: 'p',
                    text: 'Klasik bilgisayarlardaki en iyi genel amaçlı çarpanlara ayırma algoritmaları, örneğin sayı cismi eleği, polinom değil alt üstel zamanlıdır. 2048 ya da 3072 bitlik RSA klasik olarak hâlâ güvenli kabul edilir ama bu “sonsuza dek güvenli” ile aynı şey değildir: kısa anahtarlar, uygulama hataları ve kötü rastgelelik zor bir matematik problemini bir mühendislik başarısızlığına dönüştürebilir.',
                },
                {
                    type: 'p',
                    text: "Shor algoritması, yeterince büyük ve hataya dayanıklı bir kuantum bilgisayarda büyük tam sayıları çarpanlarına ayırabilir ve ayrık logaritmaları polinom zamanda hesaplayabilir. Yalnızca RSA'yı değil, Diffie-Hellman, ECDH, ECDSA, EdDSA ve ilgili şemaları da tehdit eder.",
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: "RSA'yı kendiniz uygulamayın ve mesajları ders kitabı RSA'sıyla şifrelemeyin. OAEP gibi bir dolgu olmadan RSA deterministik ve değiştirilebilirdir; imzalar da PSS gibi uygun bir şemaya ihtiyaç duyar. Kendi dolgunuzu icat etmek yerine denetlenmiş kütüphaneler ve protokoller kullanın.",
                },
            ],
        },
        {
            id: 'extended-ecc',
            title: 'ECC ve Shor: eliptik eğriler neden kuantum bilgisayarlardan da korkar',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Eliptik eğri kriptografisi (ECC) “daha çok adımlı RSA” değildir. Farklı bir zor problem kullanır: sonlu bir cisim üzerindeki eliptik eğrinin noktalarından oluşan grupta, P ve Q=kP verildiğinde k skalerini bulmak zordur. Bu, eliptik eğri ayrık logaritma problemidir (ECDLP).',
                },
                {
                    type: 'math',
                    text: 'y^2 \\equiv x^3 + ax + b \\pmod p',
                    caption: 'Sonlu bir cisim üzerinde bir eliptik eğri (tekil olmama koşuluyla).',
                },
                {
                    type: 'math',
                    text: 'Q = kP',
                    caption: "Skaler çarpım; P ve Q'dan k'yi geri elde etmek ECDLP'dir.",
                },
                {
                    type: 'p',
                    text: "Zorluk daha yoğun olduğu için ECC, çok daha kısa anahtarlarla RSA'ya denk klasik güvenliğe ulaşır. Bu yüzden telefonlarda, TLS'te, Signal'de ve blok zinciri cüzdanlarında her yerdedir. Ama Shor algoritması ayrık logaritmaları da çözer; eliptik eğriler kendiliğinden kuantum sonrası güvenli değildir.",
                },
                {
                    type: 'p',
                    text: "Shor'un özünde periyot bulma vardır. N'yi çarpanlarına ayırmak için N ile aralarında asal bir a seçin ve a'nın N modülüne göre kuvvetlerinin r periyoduna bakın:",
                },
                {
                    type: 'math',
                    text: 'f(x)=a^x \\bmod N,\\qquad f(x+r)=f(x)',
                    caption: 'Shor, çarpanlara ayırmayı bir periyot bulma problemine dönüştürür.',
                },
                {
                    type: 'p',
                    text: "Kuantum Fourier dönüşümü r'yi verimli biçimde bulabilir. r bilindiğinde bir en büyük ortak bölen hesabı N'nin çarpanlarını verebilir.",
                },
                {
                    type: 'math',
                    text: '\\gcd(a^{r/2}\\pm 1, N)',
                    caption: 'Periyot bilindikten sonraki klasik son işlem (yeniden denemek gerekebilir).',
                },
                {
                    type: 'p',
                    text: "Grover algoritması çoğu zaman Shor ile birlikte anılır ama yapısız arama için yalnızca karekök kadar hızlanma sağlar. Esas olarak simetrik anahtarların ve hash'lerin güvenlik payını etkiler; Shor'un yaptığı gibi RSA'yı ya da ECC'yi doğrudan kırmaz.",
                },
                {
                    type: 'p',
                    text: 'Kuantum sonrası geçiş bir eklenti değildir. Güncel yönelimler arasında ML-KEM (Kyber), ML-DSA (Dilithium) ve SLH-DSA (SPHINCS+) gibi standartlar ile klasik ve kuantum sonrası algoritmaları birleştiren hibrit şemalar vardır. Geçiş protokollere, sertifikalara, kütüphanelere ve donanıma dokunur; bu yüzden yıllar sürer.',
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: '“Kuantuma dayanıklı” bir geçiş sürecidir, bir coin ya da uygulama kullandığı için güvenebileceğiniz bir etiket değil. Bir proje bunu iddia ettiğinde hangi katmanın değiştirildiğini, hangi anahtar ve imza şemalarının kullanıldığını ve bağımsız bir denetim yapılıp yapılmadığını sorun.',
                },
            ],
        },
        {
            id: 'extended-protocols',
            title: 'HTTP, HTTPS ve SOCKS5: hangisi şifreler, hangisi yalnızca iletir',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: '`https://`, `http://`, `irc://` ve `socks://` dört şifreleme algoritması değildir. Bunlar giriş noktaları ya da adres yazımlarıdır. Güvenliği gerçekte belirleyen, hangi katmanın şifrelediği, şifrelemenin nerede bittiği ve kimin hâlâ üst veriyi görebildiğidir. Bir URL şemasını güvenlik kanıtı saymak, ağ güvenliğinde en sık yapılan ilk hatalardan biridir.',
                },
                {
                    type: 'p',
                    text: 'HTTP yalnızca istek ve yanıt anlamını tanımlar: istemci istek satırını, başlıkları ve gövdeyi gönderir; sunucu durum kodu, başlıklar ve gövde döndürür. HTTP/1.1 genellikle metindir, HTTP/2 ikili çerçeveler kullanır, ama ikisi de tek başına gizlilik sağlamaz. Yollar, çerezler ve form içerikleri varsayılan olarak düz metindir.',
                },
                {
                    type: 'mermaid',
                    code: `flowchart LR
    B["Tarayıcı / uygulama"] -->|"GET / HTTP/1.1<br/>Host: example.com"| P["Wi-Fi / ISS / vekil"]
    P -->|"aynı düz metin"| S["HTTP sunucusu"]
    N["Yoldaki herhangi bir atlama: okuyabilir ve değiştirebilir"] --- P`,
                    caption:
                        'HTTP’de şifreleme katmanı yoktur: yoldaki Wi-Fi, ISS, vekil ve kötü niyetli cihazlar içeriği okuyabilir ya da değiştirebilir.',
                },
                {
                    type: 'p',
                    text: 'Yani “HTTP neden düz metin?” sorusunun yanıtı, şifrelemeyi unutması değildir. HTTP yalnızca uygulama katmanının anlamını tanımlar; şifreleme alttaki TLS’ye bırakılır. HTTP’yi TLS’nin içine koyarsanız HTTPS olur. HTTP’yi Tor’un içine koyarsanız yol değişir ama HTTP’nin kendisi yine düz metindir; çıkış ya da hedef içeriği görebilir.',
                },
                {
                    type: 'p',
                    text: 'HTTPS ayrı bir uygulama protokolü değil, HTTP over TLS’dir. TLS 1.3 önce ECDHE ile ortak bir sır üzerinde anlaşır, sonra el sıkışma kaydından anahtarlar türetir, en sonunda uygulama verisini AEAD ile korur. Aşağıdaki üç formül bu üç adıma karşılık gelir. Ayrıntı fazla gelirse her paragrafın ilk cümlesini okuyup geçin.',
                },
                {
                    type: 'math',
                    text: 'S = \\operatorname{X25519}(a, B) = \\operatorname{X25519}(b, A)',
                    caption:
                        'ECDHE: iki taraf da bir özel anahtar taşır; açık anahtarları değiştirdikten sonra aynı ortak sır S’ye ulaşır.',
                },
                {
                    type: 'math',
                    text: 'K = \\operatorname{HKDF}(S, \\text{transcript})',
                    caption:
                        'Anahtar türetme: ortak sır ve el sıkışma kaydı HKDF’ye verilir, oturum anahtarları elde edilir.',
                },
                {
                    type: 'math',
                    text: 'C = \\operatorname{AEAD}(K, nonce, plaintext, aad)',
                    caption:
                        'AEAD: şifreleme ile kimlik doğrulamayı birlikte yapar; nonce yinelenmemeli, aad değişmemesi gereken bağlamı bağlar.',
                },
                {
                    type: 'p',
                    text: 'Bir sertifika “bağlandığım açık anahtar gerçekten bu alan adına mı ait?” sorusunu yanıtlar. Tarayıcı, sertifika imzasını sistemdeki ya da yerleşik CA açık anahtarıyla doğrular; alan adını, geçerlilik süresini ve kullanım amacını denetler. Certificate Transparency günlükleri yanlış düzenlemeyi yakalamayı kolaylaştırır. Sertifika sitenin iyi olduğunu değil, yalnızca bu TLS bağlantısının bu alan adına ait olduğunu kanıtlar.',
                },
                {
                    type: 'math',
                    text: '\\operatorname{Verify}(PK_{CA}, cert, sig) \\rightarrow \\{0,1\\}',
                    caption:
                        'Sertifika doğrulama: sertifika imzasını CA açık anahtarıyla doğrulayın; başarısız olursa devam etmeyin, uyarın.',
                },
                {
                    type: 'mermaid',
                    code: `flowchart LR
    B["Tarayıcı / uygulama"] -->|"TLS el sıkışması: sertifika, ECDHE"| S["HTTPS sunucusu"]
    B == "HTTP isteği (AEAD ile şifreli)" ==> S
    P["Wi-Fi / ISS / vekil"] -. "IP, SNI, DNS, trafik boyutu ve zamanı görünür" .-> B`,
                    caption:
                        'HTTPS yolu, başlıkları ve gövdeyi korur; hedef IP’yi, SNI’yi (ECH yoksa), DNS’i (DoH/DoT değilse) ve trafik desenlerini gizlemez.',
                },
                {
                    type: 'p',
                    text: 'HTTPS’nin korumadıkları: ziyaret ettiğiniz IP’yi gizlemez. TLS 1.3, ECH etkin değilse ve aradaki cihazlar desteklemiyorsa SNI’yi varsayılan olarak açık bırakır. DNS, DoH/DoT kullanmıyorsanız hâlâ düz metin olabilir. Trafik boyutu, zamanlama ve bağlantı sıklığı çıkarım için kullanılabilir. Girişten sonraki çerezler, hesap davranışı ve sunucu günlükleri TLS’nin koruma alanı dışındadır.',
                },
                {
                    type: 'p',
                    text: 'SOCKS5 bir vekil protokolüdür, şifreleme protokolü değildir. İstemci önce sürüm ve kimlik doğrulama yöntemi üzerinde vekille anlaşır, sonra `CONNECT target:port` gönderir. Vekil bağlantıyı kurduğunda baytları olduğu gibi iletir. Yerel ağı dolanabilir ve DNS çözümlemesini vekile bırakabilir (genellikle `socks5h://` yazılır), ama kendiliğinden bir şifreleme katmanı eklemez.',
                },
                {
                    type: 'mermaid',
                    code: `flowchart LR
    A["Uygulama"] -->|"1. kimlik doğrulamayı anlaş"| P["SOCKS5 vekili"]
    A -->|"2. CONNECT target:443"| P
    P -->|"3. baytları olduğu gibi ilet"| T["Hedef sunucu"]
    T -->|"yanıt"| P
    P --> A`,
                    caption:
                        'SOCKS5 yalnızca el sıkışma ve iletmeyle ilgilenir; şifrelemeyi üstteki TLS, SSH ya da Tor sağlamak zorundadır.',
                },
                {
                    type: 'p',
                    text: '`socks://` de tarayıcıların ortak URL şeması değildir; tarayıcılar SOCKS ayarlarını genellikle ağ/vekil yapılandırmasına koyar, adres çubuğuna yazmanıza izin vermez. Tor’un SOCKS5 kullanması, yerel uygulamaların trafiği Tor’a devretmek için yerel bir giriş noktasına ihtiyaç duymasındandır. Anonimlik soğan yönlendirmesinden gelir, SOCKS5’in kendisinden değil.',
                },
                {
                    type: 'ul',
                    items: [
                        'HTTP: uygulama katmanı anlamı, düz metin; yoldaki herhangi bir atlama okuyabilir ya da değiştirebilir.',
                        'HTTPS: HTTP over TLS; yol, başlıklar ve gövde şifrelenir; IP, SNI, DNS ve trafik desenleri yine açığa çıkabilir.',
                        'SOCKS5: vekil el sıkışması ve iletme; şifreleme yok; çıkışı değiştirebilir ama TLS’nin ya da Tor’un yerini alamaz.',
                        'IRC: bir uygulama protokolü; genel IRC varsayılan olarak düz metindir; ağ katmanı anonimliğinden ancak I2P/Freenet gibi bir anonim ağın içinde söz edilebilir.',
                        'Tor: soğan yönlendirme; SOCKS5’i yerel giriş noktası olarak kullanır; yönlendirme katmanını korur, çıkıştan ya da hedef uçtan sonraki düz metni korumaz.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: '“HTTPS var”, “SOCKS5 kullanıyor” ya da “adres .onion” ifadelerini güvenlik kanıtı saymayın. HTTPS yalnızca bağlantıyı ve sertifikayı, SOCKS5 yalnızca trafiğin bir vekilden geçtiğini, .onion ise yalnızca hizmetin Tor ağı içinde olduğunu kanıtlar. Oltalama sitelerinin de HTTPS’si olabilir; kötü niyetli bir vekil düz metin HTTP’nizi olduğu gibi iletebilir.',
                },
                {
                    type: 'p',
                    text: 'Bu bölümün korumadığı şey: okulun ya da iş yerinin ağ yönetimini aşmayı öğretmez ve vekili anonimlik aracı olarak görmez. Yalnızca şunu değerlendirmenize yardım eder: şu anda hangi katman şifreliyor, kim iletmekte ve kim hâlâ üst veriyi görebilmekte. Bir dahaki sefere kilit simgesi ya da vekil gördüğünüzde, etikete inanmadan önce bu üç soruyu sorun.',
                },
            ],
        },
        {
            id: 'extended-tor',
            title: 'Tor: giriş, çıkış ve köprü değiştirme',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Tor trafiği bir giriş koruyucusu, bir orta aktarıcı ve bir çıkıştan oluşan bir devreye yerleştirir. Her aktarıcı yalnızca komşu atlamayı bilir; normal durumda hiçbir aktarıcı hem kim olduğunuzu hem de nereye gittiğinizi bilmez.',
                },
                {
                    type: 'mermaid',
                    code: `flowchart LR
    C["İstemci"] -->|"IP’nizi bilir<br/>hedefi bilmez"| G["Giriş koruyucusu"]
    G -->|"yalnızca komşu atlamayı bilir"| M["Orta aktarıcı"]
    M -->|"yalnızca komşu atlamayı bilir"| X["Çıkış aktarıcısı"]
    X -->|"hedefi bilir<br/>IP’nizi bilmez"| D["Hedef"]
    D -. "çıkış IP’sini görür" .-> X`,
                    caption:
                        'Üç atlamalı devre: koruyucu IP’nizi bilir ama hedefi bilmez, orta iki ucu da bilmez, çıkış hedefi bilir ama sizi bilmez; hedef yalnızca çıkış IP’sini görür.',
                },
                {
                    type: 'p',
                    text: '.onion gizli hizmeti genel bir çıkış kullanmaz. İstemci ve hizmet, Tor ağının içinde tanıtım noktası ve buluşma noktası üzerinden buluşur; hizmet sizin IP’niz yerine bir Tor devresi görür. Yine de Tor ele geçirilmiş bir ucu ya da çıkıştan sonraki düz metni korumaz: hizmet giriş yaptığınız hesabı kaydediyorsa ya da son atlama hâlâ HTTP ise soğan yönlendirme yardım etmez.',
                },
                {
                    type: 'p',
                    text: 'Anonimlik mutlak değildir. Aynı karşı taraf hem girişinizi hem de çıkışınızı kontrol ediyor ya da gözlemliyorsa ve zamanlamayı, paket boyutlarını ve yönü ilişkilendirebiliyorsa devrenin iki ucunu eşleştirebilir. Bu bir uçtan uca korelasyon saldırısıdır. İki ucu kontrol etmek her seferinde başarıyı garanti etmez ama riski önemli ölçüde artırır.',
                },
                {
                    type: 'p',
                    text: 'Uzun süreli bir giriş koruyucusu tutmak kötü niyetli bir koruyucuyu tekrar tekrar seçme olasılığını azaltır ama aynı koruyucunun uzun süre gözlemlenmesi karşı tarafa daha çok örnek de verir. Köprüler esas olarak sansürü aşmak içindir; aynı köprüyü uzun süre kullanmak onu listelemeyi, engellemeyi ya da ilişkilendirmeyi kolaylaştırabilir. Köprüleri değiştirmek ve takılabilir taşıma yöntemleri kullanmak bu riski azaltabilir ama koruyucu güvenlik modelini zayıflatacak kadar sık değiştirmeyin.',
                },
                {
                    type: 'p',
                    text: 'Tor ağdaki kaynağınızı gizler, tarayıcı parmak izini değil. Aynı hesaba giriş yapmak, aynı dili, saat dilimini, yazı tiplerini kullanmak, dosya indirip açmak ya da ayırt edici bir metin bloğu yapıştırmak iki ziyareti birbirine bağlayabilir.',
                },
                {
                    type: 'p',
                    text: "Bir çıkış aktarıcısı şifrelenmemiş HTTP'yi, DNS'i ve bazı düz metin protokollerini görebilir. HTTPS içeriği korur ama alan adları, zamanlama ve trafik boyutu yine de sızabilir. Daha güçlü korumaya ihtiyacınız varsa yalnızca Tor'a güvenmek yerine uçtan uca şifreli bir uygulama protokolü kullanın.",
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Tor bir gizlilik aracıdır, suç aracı değil. Gazetecileri, hayatta kalanları, azınlıkları ve gündelik hayatını yaşayan sıradan insanları korur. Onu dolandırıcılık, taciz ya da yasal denetimden kaçmak için kullanırsanız sonuçlarına siz katlanırsınız.',
                },
            ],
        },
        {
            id: 'extended-i2p',
            title: 'I2P ve Sybil saldırıları',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: "I2P sarımsak yönlendirmesi kullanır: bir mesaj birden çok şifreli “diş” içerebilir ve tek yönlü tünellerden geçer. Varsayılan olarak sıradan internete bir çıkış sağlamaz; daha çok iç hizmetlere (eepsite'lar) ve eşler arası uygulamalara yöneliktir.",
                },
                {
                    type: 'p',
                    text: 'Sybil saldırısı, karşı tarafın seçilme olasılığını artırmak için çok sayıda sahte kimlik ya da düğüm oluşturmasıdır. Karşı taraf ne kadar çok düğüm kontrol ederse ya da seçim algoritması ne kadar tahmin edilebilirse, bir tünelde ya da dağıtık bir hash tablosunun kilit konumlarında tekrar tekrar görünmesi o kadar kolaylaşır ve korelasyon, engelleme ya da tutulma saldırıları mümkün olur.',
                },
                {
                    type: 'math',
                    text: 'P_{\\text{all-adversary}} \\approx f^L',
                    caption:
                        "Basitleştirilmiş model: karşı taraf düğümlerin f oranını kontrol eder ve tünelin uzunluğu L'dir; gerçek seçim daha karmaşıktır ama çeşitlilik yine de önemlidir.",
                },
                {
                    type: 'p',
                    text: 'Savunmalar arasında iş kanıtı, stake etme, itibar, düğüm çeşitliliği, floodfill kısıtlamaları, daha uzun tüneller ve daha iyi eş seçimi vardır. Hiçbiri Sybil saldırılarını tamamen ortadan kaldırmaz; yalnızca maliyeti artırır ve merkezileşmeyi azaltır.',
                },
                {
                    type: 'p',
                    text: 'I2P “geliştirilmiş bir Tor” değildir. Amaçları farklıdır: Tor genel amaçlı bir çıkış vekiline daha yakınken I2P daha çok bir iç karanlık ağdır. Hangisini kullanacağınız neye ulaşmanız gerektiğine, tehdit modelinize ve daha küçük bir ekosistemi kabul edip edemeyeceğinize bağlıdır.',
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: '“Daha çok düğüm” kendiliğinden “daha güvenli” demek değildir. Karşı taraf bulut sunucuları kiralayabilir, toplu kayıt yapabilir ve uzun süre pusuda bekleyebilir. Bir ağın Sybil saldırılarına dayanıp dayanamayacağı yalnızca düğüm sayısına değil, kimlik maliyetine, seçim algoritmalarına ve merkeziyetsizliğe bağlıdır.',
                },
            ],
        },
        {
            id: 'extended-dcnet',
            title: 'DC-Net, engelleme saldırıları ve Freenet',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: "DC-Net (Dining Cryptographers) bilgi kuramsal anonimliği hedefler: protokolün varsayımları geçerli olduğu sürece sınırsız hesaplama gücüne sahip bir karşı taraf bile mesajı kimin gönderdiğini anlayamaz. Katılımcılar ikili anahtarlar paylaşır ve maskelenmiş değerler yayınlar; tüm değerler XOR'landığında herkesin maskeleri birbirini götürür ve yalnızca gönderenin mesajı kalır.",
                },
                {
                    type: 'math',
                    text: 'M_i = m_i \\oplus \\bigoplus_{j\\ne i} k_{ij}',
                    caption: "Her katılımcı mesajını paylaşılan tüm anahtarlarla XOR'layıp yayınlar.",
                },
                {
                    type: 'math',
                    text: '\\bigoplus_i M_i = \\bigoplus_i m_i',
                    caption:
                        "Tüm yayınları XOR'lamak ikili anahtarları götürür; yalnızca bir kişi gönderdiyse geriye yalnızca o mesaj kalır.",
                },
                {
                    type: 'p',
                    text: '“Bilgi kuramsal güvenlik” “kullanımda güvenli” demek değildir. Güvenli ikili kanallara, dürüst katılımcılara, güvenilir yayına ve gizli anlaşma olmamasına bağlıdır. Bu varsayımlar gerçek dünyada kolayca bozulur.',
                },
                {
                    type: 'p',
                    text: "Engelleme saldırısı DC-Net'in klasik zayıflığıdır: kötü niyetli bir katılımcı göndermeyi reddeder, bozuk veri gönderir ya da sürekli kesintiye uğratarak protokolün tamamlanmasını önler. En iyi ihtimalle bu bir hizmet engellemedir; en kötüsünde tekrarlanan denemeler ve zamanlama farkları anonimlik kümesini küçültür. Suçlama protokolleri, anonim tespit, zaman aşımları ve yedeklilik yardımcı olabilir ama karmaşıklığı ve maliyeti artırır.",
                },
                {
                    type: 'p',
                    text: "Freenet'in iki bağlantı modu vardır. OpenNet düğümlerin yabancılarla bağlanmasına izin verir: katılmak kolaydır ve ağ daha büyüktür ama Sybil saldırılarına, trafik analizine ve kötü niyetli içeriğe daha açıktır. DarkNet yalnızca güvendiğiniz kişilere bağlanır: dışarıdakilere karşı daha dayanıklıdır ama daha küçüktür ve güven ağı üzerinden sızmaya, sosyal mühendisliğe ve kademeli anonimlik kaybına karşı savunmasızdır.",
                },
                {
                    type: 'p',
                    text: 'Modern tehdit modellerinde OpenNet güçlü anonimlik için uygun değildir. DarkNet de “kesinlikle güvenli” değildir: uzun süreli trafik korelasyonu, içerik parmak izleri, kötü niyetli dosyalar, el konulan düğümler, sohbet kayıtları ve insan hatası “anonim”i yeniden “bağlantılı”ya çevirebilir.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: "DC-Net'in bilgi kuramsal garantisi protokol hakkında bir ifadedir, belirli bir istemcinin ya da eklentinin onaylanması değil. Uygulamadaki, kimlik doğrulamadaki, yayın katmanındaki ya da meta verilerdeki bir hata kâğıt üzerindeki güvenliği boşa çıkarabilir.",
                },
            ],
        },
        {
            id: 'extended-irc',
            title: 'I2P/Freenet üzerinden IRC: anonim ağın içinde sohbet',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Önce kapsamı netleştirelim: genel IRC genellikle bir gizlilik aracı değildir. Çoğu zaman düz metin akar; sunucu IP’nizi, takma adınızı, kanallarını ve bağlantı zamanlarını görebilir. TLS yalnızca sunucuya kadar olan bağlantıyı korur, sunucunun kendisini değil. “IRC”yi aşırı gizlilik sanmak, istemci arayüzünü ağ katmanıyla karıştırmaktır.',
                },
                {
                    type: 'p',
                    text: 'Burada yalnızca I2P/Freenet üzerinden IRC ele alınıyor: IRC sohbet arayüzü olarak kalır, anonimlik alttaki ağdan gelir. I2P, IRC sunucusunu gizli hizmet olarak çalıştırır. İstemci giden tünelden girer, sunucu gelen tünelden alır; Tor’daki gibi bir çıkış düğümü yoktur. Sunucunun gördüğü şey bir I2P destination’dır, gerçek IP’niz değil.',
                },
                {
                    type: 'mermaid',
                    code: `flowchart LR
    subgraph Local["Cihazın"]
        C["IRC istemcisi"] --> R["I2P yönlendiricisi"]
    end
    subgraph Network["I2P ağı"]
        O["Giden tünel"] --> G["Sarımsak yönlendirme"] --> I["Gelen tünel"]
    end
    S["IRC sunucusu (gizli hizmet)"]
    L["Sunucu günlükleri ve kanal durumu"]
    R --> O
    I --> S
    S --> L`,
                    caption:
                        'I2P IRC: çıkış düğümü yok; sunucu bir I2P destination görür ama kanalları, takma adları, mesajları ve zamanları yine kaydedebilir.',
                },
                {
                    type: 'p',
                    text: 'Hyphanet (eski adıyla Freenet) üzerindeki IRC, FLIP (Freenet Lightweight IRC Program) üzerinden yürür; sonraları FLIRCP de eklendi. IRC istemcisi localhost:6667’ye bağlanır ve FLIP geçidi IRC trafiğini Freenet’e sarar. FMS (Freenet Message System) ayrı bir forum/NNTP benzeri ön uçtur, FLIP ile paralel çalışır ve FLIP’in taşıma katmanı değildir. FLIP resmî bir eklenti değildir; mesaj gecikmesi genellikle 30 saniyeden birkaç dakikaya çıkar, başarım ve spam direnci sınırlıdır.',
                },
                {
                    type: 'mermaid',
                    code: `flowchart LR
    subgraph Device["Cihazın"]
        C["IRC istemcisi"] --> F["FLIP geçidi (localhost:6667)"]
    end
    subgraph Network["Hyphanet / Freenet"]
        N["Freenet düğümü"] --> P["Eş / FLIP geçidi"]
    end
    R["Uzaktaki IRC eşi"]
    F --> N
    P --> R`,
                    caption:
                        'Freenet IRC: yerel FLIP geçidi IRC’yi Freenet’e sarar; güven sınırına yerel FLIP süreci, Freenet düğümü ve karşı tarafın FLIP geçidi girer.',
                },
                {
                    type: 'ul',
                    items: [
                        'Genel IRC: sunucu IP’nizi görür; TLS yalnızca sunucuya kadar korur; standart uçtan uca şifreleme yoktur.',
                        'Tor üzerinden IRC: Tor çıkış düğümü trafiği görebilir; IRC sunucusu çıkış IP’sini görür; bu “aşırı gizlilik” değildir.',
                        'I2P üzerinden IRC: sunucu gizli hizmettir; çıkış düğümü yoktur; sunucu bir I2P destination görür; içerikte uçtan uca şifreleme yine yoktur.',
                        'Freenet üzerinden IRC: yerel FLIP geçidi ve Freenet düğümü; FMS ayrı bir forum ön ucudur ve IRC taşımaz; gecikme yüksek, ekosistem küçüktür; yavaş metne uygundur, acil durumlara değil.',
                    ],
                },
                {
                    type: 'math',
                    text: 'P_{\\text{guess}} = \\frac{1}{|S|}',
                    caption:
                        'Basitleştirilmiş anonim küme: sunucunun gönderici olabileceğini düşündüğü aday kümesi S’dir. Takma ad, yazma biçimi, çevrimiçi saatler ve kanal üyeliği S’yi daraltır.',
                },
                {
                    type: 'math',
                    text: 'P_{\\text{compromise}} \\approx f^L',
                    caption:
                        'Basitleştirilmiş tünel modeli: saldırgan f oranını kontrol eder, yolun uzunluğu L’dir. Gerçek saldırılarda korelasyon vardır; f^L’yi güvenlik garantisi saymayın.',
                },
                {
                    type: 'p',
                    text: 'Bu şemadaki “şifreleme” yalnızca bağlantıyı korur: I2P/Freenet düğümleri aralarında şifreleme yapar ama IRC sunucusunun ucu düz metin mesajları yine görür. İstemci ayrıca OTR ya da uçtan uca şifreleme eklemiyorsa sunucu yöneticisi, saldırgan ya da baskı altındaki işletmeci mesajları okuyabilir. Anonim ağ “sunucunun kimi gördüğünü” çözer, “sunucunun ne gördüğünü” değil.',
                },
                {
                    type: 'ul',
                    items: [
                        'IRC’de gerçek takma adınızı, okulunuzu, kentinizi ya da sabit günlük programınızı kullanmayın; ident/realname alanlarını boş bırakın ya da anlamsız doldurun.',
                        'CTCP, DCC ve otomatik dosya aktarımını kapatın; kanallardaki bağlantılara tıklamayın; ses ya da görüntü kullanmayın.',
                        'I2P: doğru gizli hizmet destination’ına bağlandığınızı doğrulayın; genel bir IRC sunucusunu adres olarak kullanmayın.',
                        'Freenet: FLIP anlık mesajlaşma değildir; acil durumlarda kullanmayın; eklentinin kaynağını ve sürümünü doğrulayın; FLIP takma adları ve kanal kimlikleri zamanla ilişkilendirilebilir.',
                        'Sunucunun her şeyi kaydettiğini varsayın: takma adları ve kanalları düzenli olarak değiştirin, tek bir kanalda programınızı açığa çıkarmayın, başka hesaplardaki takma adları yeniden kullanmayın.',
                        'İçeriğin gizliliği önemliyse istemcinin desteklediği OTR ya da uçtan uca şifrelemeyi kullanın; içeriği korur ama kimin ne zaman ne kadar konuştuğunu gizlemez.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Bu ağlar acil durumlar için anlık iletişim kanalları değildir. Doğrudan tehlike altındaysanız önce telefonla arayın, acil servislere ulaşın ya da güvendiğiniz bir yetişkine gidin; anonim ağlar sunucunun kayıt tutmamasını, ele geçirilmemesini ya da uzun vadeli trafik korelasyonuna maruz kalmamasını garanti edemez.',
                },
            ],
        },
        {
            id: 'extended-network-map',
            title: 'Ağ haritası: GNUnet, I2P, Hyphanet ve ZeroNet',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'GNUnet, I2P, Hyphanet (eski adıyla Freenet) ve ZeroNet sık sık aynı “anonim ağlar” listesine konur, ama aynı türden sistemler değildir ve birbirlerinin yerini tutamazlar. Amaçları, kimlik modelleri, yönlendirmeleri ve başarısızlık biçimleri farklıdır. “Merkeziyetsiz”, “P2P” ve “anonim” sözcüklerini eş anlamlı saymak, sizi gerçekte hangi katmanın açığa çıkardığını görmenizi zorlaştırır.',
                },
                {
                    type: 'p',
                    text: 'GNUnet, kurup unutabileceğiniz bir tarayıcı vekilinden çok araştırma amaçlı bir P2P çerçevesine yakındır. GNS (adlandırma), CADET (uçtan uca yönlendirme), FS (dosya paylaşımı) ve RPS (rastgele eş örnekleme) gibi alt sistemler içerir. Her alt sistemin gizlilik özellikleri aynı değildir; anonimlik hangi katmanı kullandığına, karşı tarafın kim olduğuna ve yapılandırmanın doğru olup olmadığına bağlıdır. Tor’un yerine geçmez ve kurulumuyla bakımı belirgin biçimde daha zahmetlidir.',
                },
                {
                    type: 'p',
                    text: 'I2P, sarımsak yönlendirme ve tek yönlü gelen/giden tüneller kullanarak trafiği kendi ağının içinde tutar. Eepsite’lara ve P2P uygulamalarına yöneliktir; varsayılan olarak normal internete çıkış sağlamaz. Bir outproxy eklerseniz bir güven noktası daha eklemiş olursunuz. Daha hızlı bir Tor değildir; amaçları farklıdır. Ayrıntı için yukarıdaki I2P bölümüne bakın.',
                },
                {
                    type: 'p',
                    text: 'Hyphanet (eski adıyla Freenet) dağıtık, sansüre dirençli bir depolama ağıdır: düğümler şifrelenmiş içeriği birlikte saklar ve katılım OpenNet (tanımadığınız kişilerle bağlanın) ya da DarkNet (yalnızca güvendiğiniz arkadaşlarla bağlanın) üzerinden yürür. IRC desteği FLIP/FLIRCP üzerinden çalışır: IRC istemcisi yerel bir FLIP geçidine bağlanır, geçit trafiği Hyphanet’e sarar. FMS (Freenet Message System) ayrı bir forum/NNTP benzeri ön uçtur, FLIP ile paralel çalışır ve FLIP’in IRC trafiğini taşımaz. FLIP resmî değildir, fiilen bakımsızdır, ciddi bir spam koruması yoktur ve genellikle 30 saniyeden birkaç dakikaya varan gecikme ekler. Hyphanet’i sonradan Rust ile yeniden yazılan “Freenet” projesiyle karıştırmayın; farklı sistemlerdir.',
                },
                {
                    type: 'p',
                    text: 'ZeroNet web sitelerini BitTorrent/DHT üzerinden dağıtır ve siteleri Bitcoin tarzı adreslerle tanımlar; böylece bir site merkezî sunucu olmadan var olabilir. Ama bu dağıtık yayıncılıktır, anonim ağ değildir: varsayılan yapılandırma IP’nizi açığa çıkarır, DHT ve eş bağlantıları ağ izleri bırakır. Son sürümü 2019’daki v0.7.1’dir ve fiilen bakımsızdır. Onu tarihsel ve ibretlik bir örnek olarak görün, öneri olarak değil.',
                },
                {
                    type: 'mermaid',
                    code: `flowchart LR
    U["Kullanıcı"]
    U --> GN["GNUnet<br/>GNS / CADET / FS / RPS"]
    U --> I2P["I2P tünelleri"] --> E["Eepsite / gizli hizmet"]
    U --> HY["Hyphanet düğümü"] --> FL["FLIP / FLIRCP IRC"]
    U --> ZN["ZeroNet<br/>BitTorrent + DHT"]
    N1["I2P: varsayılan çıkış vekili yok"] -.-> I2P
    N2["ZeroNet: varsayılan olarak IP’yi açar"] -.-> ZN
    N3["GNUnet: araştırma çerçevesi"] -.-> GN`,
                    caption:
                        'Dört tasarım, dört güven sınırı: GNUnet bir araştırma çerçevesi, I2P varsayılan olarak genel internete çıkmaz, Hyphanet depolama ve FLIP ön uçlarına odaklanır, ZeroNet IP’nizi gizlemez.',
                },
                {
                    type: 'ul',
                    items: [
                        'GNUnet: kimlik GNS adı ve anahtarlardır; yönlendirme alt sisteme bağlıdır (uçtan uca için CADET, rastgele eş örnekleme için RPS); araştırma amaçlı bir P2P çerçevesidir; IP’nin görünüp görünmemesi taşıma katmanına ve yapılandırmaya bağlıdır; deneyseldir, yapılandırması ağırdır; yanlış yapılandırmaya ve alt sistemler arası üst veriye karşı korumaz.',
                        'I2P: kimlik bir destination anahtarıdır; sarımsak yönlendirme ve tek yönlü tüneller; eepsite’lar ve iç P2P; eşler gerçek IP’nizi görmez ama yerel yönlendiriciniz ve ISS I2P çalıştırdığınızı bilir; varsayılan çıkış vekili yoktur; ekosistem küçüktür; uç içeriğini ve trafik desenlerini korumaz.',
                        'Hyphanet: içerik ve düğüm kimlikleri anahtar tabanlıdır; OpenNet/DarkNet ile dağıtık depolama; sansüre dirençli yayın ve yavaş sohbet; OpenNet sizi tanımadığınız kişilere açar, DarkNet yalnızca güvenilen eşlere bağlanır; eski bir projedir, FLIP resmî değildir ve bakımsızdır; uçları ya da içeriğin kendisini korumaz, FLIP’in gecikme ve spam sorununu da çözmez.',
                        'ZeroNet: Bitcoin tarzı adresler siteleri tanımlar; BitTorrent/DHT; dağıtık web siteleri; varsayılan olarak IP’nizi açığa çıkarır; 2019’dan beri fiilen bakımsızdır; anonimliği korumaz, çünkü hiçbir zaman anonim bir ağ değildi.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Hiçbirinin korumadığı şeyler: ele geçirilmiş bir cihaz, ekran görüntüleri, hesap giriş davranışı ya da kendi yayımladığınız içerik. Hiçbiri ucun dürüst olduğunu garanti etmez ve hiçbiri “bir ağ kullandım” ifadesini “izlenemem” hâline getirmez. Merkeziyetsizlik de anonimlik değildir: daha çok düğüm ve kopya içeriği silmeyi zorlaştırır, yayıncıyı bulmayı kolaylaştırmaz.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Deneysel yazılımlar güvenli tarafta kalıp durabilir ya da bir şeyler ters gittiğinde açık verip gerçek IP’nizi, DNS’inizi, eş listesini veya zaman damgalarını sızdırabilir. Önce küçük ölçekte deneyin ve trafiğin gerçekte hangi yoldan gittiğini doğrulayın; “kuruldu” demek “güvenli” demek değildir.',
                },
            ],
        },
        {
            id: 'extended-messaging',
            title: 'Mesajlaşma: Session, SimpleX ve IRC’nin güven sınırları',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: '“Hangi mesajlaşma uygulaması en güvenli?” genellikle yanlış sorudur. Daha faydalı soru şudur: mesaj benim cihazımdan alıcının cihazına giderken kimden geçiyor, her atlama neyi görebiliyor ve alıcı çevrimdışıyken mesaj nerede bekliyor? Session, SimpleX ve IRC üç farklı ödünleşmeyi temsil eder. Hepsi içeriği şifreleyebilir; hiçbiri bütün üst veriyi sizin yerine gizlemez.',
                },
                {
                    type: 'p',
                    text: 'Session telefon numarası ya da e-posta istemez; hesap anahtarlarla tanımlanır. Mesajlar Oxen Service Nodes ağından soğan yönlendirmeyle geçer ve içerik uçtan uca şifrelenir. Alıcı çevrimdışıysa mesajlar teslimata kadar bir hizmet düğümünde saklanabilir. Bedeli: en az bir hizmet düğümü IP’nizi görebilir, düğüm işletmecileri mesaj boyutunu ve zamanını da görebilir. Bu izlemeyi pahalılaştırır ama bir anonimlik düğmesi değildir.',
                },
                {
                    type: 'p',
                    text: 'SimpleX’te genel bir kullanıcı kimliği yoktur; yalnızca bağlantı başına eşleştirilmiş kuyruk kimlikleri vardır. İki taraf mesajları SMP aktarma sunucuları üzerinden değişir. “Kim olduğunuz” ve “nerede olduğunuz” bilgisini protokolden çıkarmaya çalışır, ama aktarma sunucusu yine kuyrukları, bağlantı zamanlarını ve mesaj boyutlarını görür; trafiği Tor ya da başka bir örtü katmanından geçirmiyorsanız IP’niz de görülebilir. Genel kimlik olmaması, üst veri olmaması demek değildir.',
                },
                {
                    type: 'p',
                    text: 'I2P/Freenet üzerinden IRC başka bir yaklaşımdır: yeni bir sohbet protokolü icat etmez, var olan IRC’yi anonim bir ağın içine koyar. Örtü katmanı IP’nizi gizler; IRC sunucusu ya da eşi mesaj içeriğini yine görür. İstemci OTR ya da uçtan uca şifreleme eklemiyorsa sunucu yöneticisi, saldırgan ya da baskı altındaki işletmeci okuyabilir. FLIP gecikmesi yüksektir, acil durumlar için uygun değildir. Topoloji yukarıdaki IRC bölümünde anlatılıyor.',
                },
                {
                    type: 'mermaid',
                    code: `flowchart LR
    subgraph S["Session"]
        SC["İstemci"] -->|"en az bir düğüm IP’nizi görebilir"| SN["Oxen Service Nodes<br/>soğan yönlendirme"]
        SN -->|"çevrimdışı mesajları saklayabilir"| SR["Alıcı"]
    end
    subgraph X["SimpleX"]
        XC["İstemci"] -->|"SMP kuyruğu"| XQ["Aktarma sunucusu<br/>kuyruk ve bağlantı üst verisini görür"]
        XQ --> XR["Alıcı"]
    end
    subgraph I["I2P/Freenet üzerinden IRC"]
        IC["IRC istemcisi"] -->|"örtü IP’yi gizler"| IO["I2P / Freenet"]
        IO --> IS["IRC sunucusu / eş<br/>OTR/E2EE yoksa düz metni görür"]
    end`,
                    caption:
                        'Üç yol, üç açık yüzey: Session’ın hizmet düğümleri IP’nizi görebilir, SimpleX’in aktarma sunucusu kuyruk üst verisini görür, IRC uçları mesaj içeriğini görür.',
                },
                {
                    type: 'ul',
                    items: [
                        'Kimlik: Session anahtar tabanlı hesaplar kullanır, telefon numarası ya da e-posta gerekmez; SimpleX’te genel kimlik yoktur, yalnızca eş/kuyruk kimlikleri vardır; IRC takma ad kullanır, değiştirilebilir ama kanal üyeleri zamanla ilişkilendirebilir.',
                        'Yönlendirme: Session Oxen hizmet düğümlerinden ve soğan yönlendirmeden geçer; SimpleX SMP aktarma kuyruklarından; IRC I2P/Freenet örtüsünden.',
                        'Çevrimdışı teslim: Session mesajı bir hizmet düğümünde saklayabilir; SimpleX SMP aktarma kuyruğunda bekletir; IRC genellikle iki tarafın da çevrimiçi olmasını bekler ve FLIP çok yavaştır.',
                        'Uçtan uca şifreleme: Session’da varsayılan olarak açık; SimpleX’te varsayılan olarak açık; IRC’de standart yoktur, OTR ya da istemciye özel bir yöntem gerekir.',
                        'IP görünürlüğü: Session’da en az bir hizmet düğümü görebilir; SimpleX’te Tor kullanmıyorsanız aktarma sunucusu görebilir; IRC’de örtü IP’yi gizler ama yerel ağ örtüye bağlandığını yine bilir.',
                        'Üst veri: Session düğüm işletmecilerine bir miktar bilgi verir; SimpleX en aza indirir ama kuyruklar ve bağlantı zamanları kalır; IRC sunucusu kanalları, takma adları, mesaj zamanını ve uzunluğunu görür.',
                        'Olgunluk: Session ve SimpleX görece yenidir; denetim, ekosistem ve uzun vadeli kararlılık sınırlıdır; IRC eskidir ama uygulamaları ve toplulukları parçalıdır.',
                        'En uygun kullanım: Session kolaylık ve çevrimdışı teslim isteyenler için; SimpleX genel kimlik göstermek istemeyen ve elle bağlantı kurmayı kabul edenler için; IRC yavaş metin toplulukları için, acil durumlar için değil.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Korumadıkları şeyler: ele geçirilmiş bir cihaz, kötü niyetli bir istemci, bildirim hizmetleri, ekran görüntüleri, kişi listeleri ve sunucu günlükleri uçtan uca şifrelemenin dışındadır. Anlık bildirimler “kimin ne zaman mesaj gönderdiğini” bildirim sağlayıcısına açığa çıkarabilir; kişi grafiği başlı başına üst veridir; karşı taraf ekran görüntüsü alabilir, mesajı iletebilir ya da sohbeti dışa aktarabilir. E2EE içeriği korur; kiminle, ne zaman ve ne kadar konuştuğunuzu değil.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: '“Uçtan uca şifreli” ile “anonim”i karıştırmayın. E2EE içeriğin gizliliğini ve bütünlüğünü sağlar; anonimlik ağ katmanına, hesap modeline ve sizin kendi alışkanlıklarınıza bağlıdır. İçeriği şifreleyen bir mesajlaşma uygulaması yine de IP’nizi, kişilerinizi ve çevrimiçi olduğunuz saatleri bilebilir.',
                },
            ],
        },
        {
            id: 'extended-monero',
            title: 'Monero çoklu imza ve anonimlik',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Monero gizliliği varsayılan olarak protokolün içine koyar: halka imzalar kimin harcadığını, gizli adresler kimin aldığını ve RingCT ne kadar harcandığını gizler. Bu, şeffaf bir deftere sonradan karıştırıcı eklemekten çok varsayılan gizliliğe yakındır.',
                },
                {
                    type: 'p',
                    text: 'Halka imza, doğrulayıcının bir kümedeki anahtarlardan birinin imzaladığını bilmesini sağlar ama hangisi olduğunu değil. Daha büyük bir halka daha büyük bir aday kümesi demektir ama nitelik boyuttan daha önemlidir: tuzaklar kolayca ayırt edilebiliyorsa etkili anonimlik kümesi küçülür.',
                },
                {
                    type: 'math',
                    text: '\\operatorname{Verify}(\\sigma,\\{P_1,\\ldots,P_n\\})=1',
                    caption:
                        'Halka imza: doğrulama yalnızca n açık anahtardan birinin imzaladığını gösterir, hangisi olduğunu değil.',
                },
                {
                    type: 'p',
                    text: "Aynı çıktının iki kez harcanmasını önlemek için Monero bir anahtar görüntüsü kullanır. Bu, özel anahtardan ve karşılık gelen açık anahtarın hash'inden türetilir. Doğrulayıcılar daha önce görünüp görünmediğini kontrol edebilir ama ondan özel anahtarı elde edemez.",
                },
                {
                    type: 'math',
                    text: 'I = k\\,\\mathcal{H}_p(P)',
                    caption:
                        'Basitleştirilmiş anahtar görüntüsü; gerçek yapı alan ayrımı ve başka ayrıntılar da içerir.',
                },
                {
                    type: 'p',
                    text: 'Çoklu imza farklı bir sorunu çözer: N anahtarın M tanesi fonları birlikte kontrol eder ve harcamak için en az M imza gerekir. Ortak saklama, emanet, kurum hazineleri ve tek bir anahtarın çalınma riskini azaltmak için yararlıdır. Çoklu imza tek başına bir işlemi daha anonim yapmaz; değiştirdiği şey anahtar yönetimidir, defterin görünürlüğü değil.',
                },
                {
                    type: 'p',
                    text: "Monero mutabakat için iş kanıtı (RandomX) kullanır. Bitcoin de iş kanıtı kullanır ama Bitcoin'in defteri şeffaftır ve adresleri anonim değil takma adlıdır. Bir “gizlilik coin'ini” yasal bir kalkan saymak tehlikelidir: borsalar yatırımları reddedebilir ya da varlıkları dondurabilir ve KYC, IP ve zamanlama verileriyle birleşen zincir analizi sizi yine de bulabilir.",
                },
                {
                    type: 'p',
                    text: 'Çoklu imzanın riskleri arasında kayıp anahtarlar, sahipler arasında gizli anlaşma, uygulama hataları, koordinasyon sırasındaki meta veriler ve karmaşık kurtarma vardır. Önce küçük bir tutarla deneyin; ciddi para emanet etmeden önce adreslerin, imzalamanın ve yedeklerin hepsinin geri yüklenebildiğini doğrulayın.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: "“Varsayılan olarak gizli” “izlenemez” demek değildir. Zincir üstü gizlilik yalnızca zincir üstündeki kısmı kapsar. Borsa KYC'si, ağ meta verileri, cüzdan yedekleri, sohbet kayıtları ve insan hatası, bir kişiyi tanımlamak için çoğu zaman kriptografiyi kırmaktan çok daha kolay yollardır.",
                },
            ],
        },
        {
            id: 'extended-consensus',
            title: 'PoW, PoS, PoA ve Bitcoin neden izlenebilir',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: "Bir mutabakat mekanizması sonraki bloğu kimin yazabileceğine karar verir. İşlemlerin gizli olup olmadığına karar vermez. PoW'u, PoS'u ya da PoA'yı bir gizlilik özelliğiyle karıştırmak kriptodaki en yaygın kategori hatalarından biridir.",
                },
                {
                    type: 'p',
                    text: 'İş kanıtı (PoW) blok üretme hakkı için bilgi işlem gücü ve enerjiyle yarışır; zinciri yeniden düzenlemek için saldırganın hash gücünün büyük bir payına sahip olması gerekir. Hisse kanıtı (PoS) önericileri ve onaylayıcıları stake edilen ekonomik değerle seçer ve kötü davranış için kesinti (slashing) uygular. Yetki kanıtı (PoA) yetkilendirilmiş doğrulayıcılar kullanır; konsorsiyum zincirlerine ya da test ağlarına uyar ama daha merkezi bir güven modeline sahiptir.',
                },
                {
                    type: 'math',
                    text: '\\mathbb{E}[T_{\\text{PoW}}]=\\frac{D}{h},\\qquad P_i^{\\text{PoS}}=\\frac{s_i}{\\sum_j s_j}',
                    caption:
                        "Basitleştirilmiş sezgi: PoW blok süresi zorluğa ve hash oranına bağlıdır; PoS'ta seçilme olasılığı stake payına bağlıdır.",
                },
                {
                    type: 'p',
                    text: "Pek çok gizlilik coin'i gerçekten PoW kullanır: bazıları ön madenciliği ve ICO merkezileşmesini önlemek istedi, bazıları ASIC direnci istedi (örneğin Monero'nun RandomX'i), bazıları ise bu seçimi yalnızca devraldı. Ama “PoW coin'lerinin çoğu gizlilik coin'idir” yanlıştır; PoW projelerinin büyük çoğunluğu gizlilik coin'i değildir. Korelasyon nedensellik değildir.",
                },
                {
                    type: 'p',
                    text: "Bitcoin anonim değil, takma adlıdır. UTXO defteri herkese açık, kalıcı ve izlenebilirdir. Zincir analizi genellikle ortak girdi sahipliğini (birlikte harcanan adresler tek bir cüzdana ait olabilir), para üstü adreslerini, zamanlamayı, tutar desenlerini, adreslerin yeniden kullanımını, borsa KYC'sini, IP ve düğüm gözlemini ve zincir dışı sohbet kayıtlarını kullanır. Bunlardan birkaçı örtüşürse bir takma ad bir insana dönüşebilir.",
                },
                {
                    type: 'p',
                    text: 'İnsanlar bazen sorar: Ethereum PoS olduğuna göre adresleri dondurulmaktan kurtulamaz mı? Daha doğrusu: Ethereum protokolünde banka tarzı bir “bu adresi dondur” düğmesi yoktur ama dondurma ve sansür pek çok katmanda gerçekleşebilir. Doğrulayıcılar ve aktarıcılar bir işlemi eklemeyi reddedebilir; stake edilen fonlar kesintiye uğrayabilir; USDC ve USDT gibi stabil coin sözleşmeleri ihraççının talimatıyla bakiyeleri dondurabilir; borsalar yatırma ve çekmeleri dondurabilir; köprüler durabilir; RPC sağlayıcıları ve ön yüzler erişimi engelleyebilir. PoS dondurmaya karşı bir sihir değildir.',
                },
                {
                    type: 'p',
                    text: 'PoS kesinliği yeniden düzenlemeleri pahalı hâle getirir ama bu yalnızca zincir düzeyinde geri almanın zor olduğu anlamına gelir; her adresin koşulsuz işlem yapabileceği anlamına gelmez. Sansür direnci protokolün, ekonominin ve sosyal katmanın birleşik bir özelliğidir, bir mutabakat algoritmasının tek bir özelliği değil.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Bir tehdit modeli kurarken “mutabakat mekanizması”nı “gizlilik” ya da “sansür direnci” ile eş anlamlı saymayın. Zincir analizini, borsa uyumunu, stabil coin ihraççılarını, RPC sağlayıcılarını, cüzdan ön yüzlerini, ağ katmanını ve kendi kullanım alışkanlıklarınızı da düşünmeniz gerekir.',
                },
            ],
        },
        {
            id: 'extended-high-threat',
            title: 'Yüksek tehdit ortamları: önce bunu okuyun',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Bu grup “daha ileri bir güvenlik rehberi” değil, “maliyeti yüksek istisna”dır. Yalnızca internette geziniyor, okula gidiyor ve ilacınızı alıyorsanız yukarıdaki temel bölümler yeterlidir. Buradaki her şeyi kullanmak genellikle başarısızlık noktalarını artırır, sizi daha dikkat çekici yapar ve hatta dışarıdan gelecek yardımdan koparabilir.',
                },
                {
                    type: 'p',
                    text: 'Kimin için: zaten takip edilen ya da tehdit edilen, cihazları kontrol ediliyor olabilecek, güvensiz bir ilişkinin içinde bilgi iletmek zorunda olan ya da zorla tıbbi tedavi veya zorla “düzeltme” ile karşı karşıya olan insanlar. Kimin için değil: yalnızca bir ebeveynin sohbet kaydınızı görmesinden endişe eden ya da sadece “biraz daha güvende” olmak isteyen biri.',
                },
                {
                    type: 'p',
                    text: 'Yüksek tehdit önlemlerinin ortak bedelleri: bağlantıyı kaybetmek ya da sessizliğe gömülmek, bakım yükü, olağandışı davranış, fark edilirseniz daha ağır sonuçlar ve bir şey ters giderse başvuracak kimsenin olmaması.',
                },
                {
                    type: 'p',
                    text: 'Tek bir ilke: önce sonuçları azaltın, sonra olasılığı. Fark edilme olasılığını sıfıra indiremezsiniz; yapabileceğiniz şey, fark edilirseniz gidecek bir yerin, yardım edecek birinin, kanıtların ve ilacınızın olmasını sağlamaktır.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Fiziksel güvenliğiniz tehdit altındaysa güvendiğiniz bir yetişkine, yerel polise ya da acil servislere, hukuki yardım kuruluşuna veya bir trans destek örgütüne başvurmayı önceleyin. Yüksek tehdit teknikleri dış yardımın yerini tutmaz.',
                },
                {
                    type: 'p',
                    text: 'Aşağıdaki her bölüm yalnızca ilkeleri, riskleri ve alternatifleri ele alır; adım adım gizli prosedürler vermez. Nedeni “ahlak” değildir. Herkese açık bir belgeyi sizin yanınızda dolandırıcılar, istismarcılar ve kolluk kuvvetleri de okur ve bu prosedürler gerçek hayatta çoğu zaman başarısız olur.',
                },
                {
                    type: 'p',
                    text: "Bu grup, herkese açık görüşme ve gerginlik azaltma araştırmalarından yararlanır: Dianiska, Quas ve Lyon (2024), ergenlerle yapılan görüşmelere dair sistematik bir derlemede önce yakınlık kurmanın, açık uçlu sorular kullanmanın ve tehditten kaçınmanın anlatılanların eksiksizliğini ve doğruluğunu artırdığını buldu; Price ve Baker'ın (2012) gerginlik azaltma derlemesi uyaranı azaltmayı, seçenek sunmayı ve güvenli bir mesafeyi korumayı vurgular; Fenaughty ve arkadaşları (2023) cinsel yönelimi ya da cinsiyet kimliğini değiştirme girişimlerinin daha kötü ruh sağlığıyla ilişkili olduğunu buldu; Bersani ve arkadaşları (2020) sanrılı ya da zorlayıcı bağlamlarda EKT için bilgilendirilmiş onamın etik güçlüklerini tartıştı. Bu çalışmalar kullanım kılavuzu değildir; hangi uygulamaların kanıta dayandığını, hangilerinin ise yalnızca sert laf olduğunu söylerler.",
                },
            ],
        },
        {
            id: 'extended-high-threat-device',
            title: 'Cihazlar ve konum: “kapalı” “çevrimdışı” demek değildir',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'İlkeyle başlayın: bir telefonun konumunun bulunup bulunamayacağı hâlâ bir ağa bağlı olup olmadığına, onun yerine bildirim yapabilecek yakındaki cihazlara ve hesabı kimin kontrol ettiğine bağlıdır. Telefonu kapatmak yalnızca ana işlemciyi ve çoğu telsizi kapatır; bazı düşük güçlü bulma özellikleri yine de çalışabilir.',
                },
                {
                    type: 'p',
                    text: 'iPhone 11 ve sonrasında, iOS 15 ve sonrasıyla, “Bul ağı” açıksa telefon kapatıldıktan sonra da yakındaki Apple cihazları aracılığıyla, genellikle sınırlı bir süre (yaklaşık 24 saat) bulunabilir. Sistem sürümleri, bölgeler ve ayarlar davranışı değiştirir; “kapalı = güvenli” diye varsaymayın.',
                },
                {
                    type: 'p',
                    text: 'Faraday çantası radyo sinyallerini metalle engelleyerek çalışır. Yararlıdır ama bedeli, mesaj ya da arama alamamanız ve yardım çağıramamanızdır; sık kullanmak gözlemlenebilir bir davranış örüntüsü yaratır. Gündelik bir eşya değil, çevrimdışı olmanız gereken belirli durumlar için bir araçtır.',
                },
                {
                    type: 'p',
                    text: "Sistem kademeleri: temel düzey sistem güncellemeleri, güçlü bir kilit ekranı parolası, tam disk şifreleme ve gereksiz konum, reklam ve bulut eşitlemesinin kapatılmasıdır. Bir sonraki kademe GrapheneOS (uyumlu bir Pixel gerektirir) ya da Tails'tir. Üst kademe, tam disk şifrelemeyle birlikte Qubes, Whonix ya da OpenBSD'dir. Her kademe bakım maliyetini artırır; sürdüremediğiniz bir Qubes kurulumu varsayılan sistemden daha tehlikelidir.",
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: '“Gizlilik odaklı bir işletim sistemi kurdum”u güvenliğin kanıtı saymayın. Telefon numaranız, hesaplarınız, ödemeleriniz, okulunuz ya da işyeriniz, aileniz, kameralar, baz istasyonları ve gerçek dünyadaki hareketleriniz sizi yine de birbirine bağlayabilir.',
                },
                {
                    type: 'p',
                    text: 'İzlendiğinizden şüpheleniyorsanız: yalnızca telefonunuzu değil, çantanızı, arabanızı, hediyeleri, şarj aletlerini, anahtarlıkları ve duman dedektörlerini de kontrol edin; güzergâhlarınızı ve saatlerinizi değiştirin; güvendiğiniz birine söyleyin ve gerekirse profesyonel bir kuruluşa başvurun. Kişiyle tek başınıza yüzleşmeyin.',
                },
                {
                    type: 'p',
                    text: 'Düşük maliyetli bir alternatif: hassas işleri gündelik telefonunuzdan ayırın. Hassas işler için başka bir cihaz, hesap ve ağ kullanın; gündelik telefonu normal tutun ki “birden ortadan kaybolmuş” gibi görünmesin.',
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: '“Kapalıyken konum takibi” fikriyle kendinizi korkutmayın ve onu her şeyi açıklayan bir neden saymayın. Cihazlar, sistemler ve hesap ayarları çok farklıdır; önce kendi ayarlarınızı kontrol edin, sonra tehdit modelinizi kurun.',
                },
            ],
        },
        {
            id: 'extended-high-threat-money',
            title: 'Cüzdanlar ve yedekler: kurtarma ifadesi kök anahtardır',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Donanım cüzdanı nasıl çalışır: özel anahtar ya da kurtarma ifadesi çevrimdışı saklanır ve imzalama cihazın içinde gerçekleşir. Bilgisayarınızdaki zararlı yazılımın özel anahtarı doğrudan çalmasına karşı korur ama “kurtarma ifadesinin fotoğrafını çekip telefonunuzda saklamanıza”, “cihazı ve ifadeyi aynı kutuda tutmanıza” ya da “zorlanmanıza” karşı korumaz.',
                },
                {
                    type: 'p',
                    text: "Kurtarma ifadesi kök anahtardır: ona sahip olan herkes cüzdanı geri yükleyip varlıkları taşıyabilir. Monero'nun defter gizliliği “dışarıdakilerin işlemi görememesini” korur, “ifadeye sahip olan kişiye” karşı korumaz.",
                },
                {
                    type: 'p',
                    text: 'Yedekleme ilkeleri: kurtarma ifadesini ve cihazı ayrı tutun; farklı yerlerde en az iki kopya bulundurun; bir parola katmanı ekleyin; büyük tutarlar için çoklu imza ya da Shamir bölmesi kullanın; geri yüklemeyi düzenli olarak deneyin.',
                },
                {
                    type: 'p',
                    text: 'Ortamlar: metal plakalar yangına ve suya dayanır ama daha dikkat çekicidir ve saklaması zordur; kâğıt saklaması kolaydır ama ateşe, suya ve böceklere karşı savunmasızdır. Kurtarma ifadesini fotoğraflanacak, taranacak ya da buluta eşitlenecek hiçbir yere yazmayın; “bir yığın USB belleğin arasına sakladım”ı tek planınız yapmayın, çünkü cihaz alınırsa ifade de onunla birlikte kaybolabilir.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Kâğıt ya da metal plaka yutmayın. Yemek borunuzu tıkamayacaklarını ya da kesmeyeceklerini garanti edemezsiniz; bunu yaparken görülmek kanıt yok etmek gibi görünür ve yedeğiniz de gider. Uç bir durumda ihtiyacınız olan şey vücudunuza bir şey sokmak değil, “ayrı saklama ve güvendiğiniz birinin bir kopyayı tutması”dır.',
                },
                {
                    type: 'p',
                    text: 'Varlıklarınız aileniz ya da partneriniz tarafından kontrol edilebilecekse: önce küçük bir tutarla deneyin; tüm paranızı tek bir cüzdanda tutmayın; işlem kayıtlarını saklayın; yerel yasaları öğrenin ve gerekirse bir avukata danışın. Mahkeme kararlarından, nafaka ya da borç yükümlülüklerinden kaçmak için kripto para kullanmayın.',
                },
                {
                    type: 'p',
                    text: 'Daha teknik ayrıntılar için “Monero çoklu imza ve anonimlik” bölümüne bakın; bu bölüm yalnızca yedeklemeyi ve fiziksel güvenliği ele alır.',
                },
            ],
        },
        {
            id: 'extended-high-threat-comms',
            title: 'Gözetim altında iletişim: önce dijital, sonra fiziksel',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Telefonunuz ya da odanız aranabiliyorsa ya da dışarı çıkmanıza izin verilmiyorsa, ilk ilke “daha derine saklayın” değil, “saklanması gerekeni azaltın”tır. Yüz yüze söyleyebiliyorsanız yazılı iz bırakmayın; sıradan bir bahane açıklıyorsa karmaşık bir hikâye uydurmayın.',
                },
                {
                    type: 'p',
                    text: 'Önce dijital: güvendiğiniz yetişkinleri, okulun ya da kütüphanenin cihazlarını, Signal ya da SimpleX gibi uçtan uca şifreli araçları, ayrı hesapları ve cihazları, kilit ekranlarını, kapalı bildirim önizlemelerini ve geçmişin düzenli temizlenmesini kullanın. İki kimliği aynı telefon numarası, e-posta ya da profil resmiyle birbirine bağlamayın.',
                },
                {
                    type: 'p',
                    text: 'Ailenizin bilgisayarını ya da telefonunu kullanmak zorundaysanız: gizli pencere güvenlik değildir; izleme ya da ebeveyn denetimi yazılımı olup olmadığını kontrol edin; hassas hesaplara giriş yapmayın; işiniz bitince oturumu kapatın; otomatik doldurma ya da indirme geçmişi bırakmayın.',
                },
                {
                    type: 'p',
                    text: 'Güvenilir aracı: ailenizin şüphelenmeyeceği bir yetişkin, arkadaş, öğretmen ya da sosyal hizmet uzmanı bulun ve sizin yerine mesaj iletmesini isteyin; sıradan bir parola kelime üzerinde anlaşın; ondan kaldırabileceğinden fazla risk üstlenmesini istemeyin.',
                },
                {
                    type: 'p',
                    text: 'Ölü posta kutusu nasıl çalışır: bir “değiş tokuşu” bırakma, işaretleme ve alma adımlarına böler, böylece iki taraf aynı anda orada bulunmaz. “Aynı anda buluşamıyoruz” sorununu çözer; sahte malları, araya girilmeyi, kontrollü teslimatı, zorlamayı, satış sonrası desteği ya da kanıtı çözmez. Herhangi bir halka görülürse bütün zincir açığa çıkar.',
                },
                {
                    type: 'p',
                    text: 'Bu bölüm neden yer seçimini, işaretlemeyi, bırakmayı ya da almayı anlatmıyor: herkese açık bir belgeyi dolandırıcılar, istismarcılar, kolluk kuvvetleri ve kötü niyetli okurlar da okur; tek bir örnek bir şablona dönüşür; gerçekte hava durumu, hayvanlar, yoldan geçenler, kameralar, sabit güzergâhlar, parmak izleri, DNA ve ıssız bir yerde almanın fiziksel riski bir “zekice numarayı” kanıta çevirebilir.',
                },
                {
                    type: 'p',
                    text: 'Fiziksel bir aktarıma ihtiyacınız varsa: güvenilir bir aracıyı, okulda ya da işte herkesin önünde bir teslimi veya posta ve kargoyu (adrese ve alıcıya dikkat ederek) tercih edin ya da bilgiyi küçük, göze çarpmayan parçalara bölün. Evinizin ya da okulunuzun yakınında almayın; sabit bir saat kullanmayın; ıssız bir yere tek başınıza gitmeyin; eksiksiz okunabilir bilgi bırakmayın.',
                },
                {
                    type: 'p',
                    text: 'Karşınızdakini savunmaya geçirmeden bilgi nasıl sorulur: açık uçlu sorular kullanın (“Sonra ne olacak?”, “Bu tahlili kim istedi?”), önce yakınlık kurun, sonra ayrıntıları sorun; sorgu ya da tehditle başlamayın; doğru duyduğunuzdan emin olmak için karşınızdakinin sözlerini tekrarlayın; reddederse zorlamak yerine başka bir zaman ya da başka bir kişiyle deneyin. Ergen görüşmeleri üzerine araştırmalar, daha eksiksiz anlatım için “önce yakınlık, açık uçlu sorular, tehditten kaçınma” yaklaşımını destekler (Dianiska ve ark., 2024; Nahouli ve ark., 2021).',
                },
                {
                    type: 'ul',
                    items: [
                        'Nedeni değil süreci sorun: “Bu tahlili kim ayarladı?”, “Sonuçları kim görecek?”, “Yaptırmazsam sonra ne olur?” Süreç soruları “Benden şüpheleniyor musunuz?” sorusundan daha kolay yanıtlanır.',
                        'Her seferinde tek bir soru sorun; karşınızdaki savunmaya geçerse konuyu değiştirin ve sonra geri dönün; tekrar tekrar sorgulamak insanların sohbeti bitirmek istemesine yol açar.',
                        'Onların sözleriyle doğrulayın: “Yani imzalamazsam okul aileme haber verecek, öyle mi?” Sonuçları kendi ağızlarıyla açıkça söylesinler.',
                        '“Herkes böyle yapıyor” ya da “ailen zaten biliyor” derlerse ayrıntı isteyin: “Bunu kim söyledi? Ne zaman? Aslını görebilir miyim?”',
                        'Çelişkileri o anda yüzlerine vurmayın; not alın ve sonra güvendiğiniz bir yetişkinle kontrol edin. O an bir cümleyi kazanmak güvenliğinize mal olabilir.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Ağzınızdan laf alınmasına nasıl izin vermezsiniz: yalnızca gerekeni yanıtlayın; emin değilseniz “Bilmiyorum” ya da “Sormam gerek” deyin; işbirliği yapıyor görünmek için bir şey uydurmayın; biri “herkes böyle yapıyor” ya da “ailen zaten biliyor” diye baskı yaparsa ayrıntı isteyin; duygusal olarak gerginken karar vermeyin.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: '“Polisi ararım”ı tehdit olarak söylemeyin ve karşınızdakini “kanıtım var” ya da “tanıdıklarım var” diye korkutmaya çalışmayın. Sert laf güvenli bir durumda işe yarayabilir; şiddet içeren bir durumda genellikle işleri tırmandırır. Polisi aramak bir eylemdir, bir replik değil.',
                },
            ],
        },
        {
            id: 'extended-high-threat-medical',
            title: 'Zorla kan tahlili ve zorla tıbbi bakım: önce neye bakıldığını öğrenin',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Kan tahlili kanınızdaki belirteçleri ölçer; “yakın zamanda ilaç aldın mı” sorusu için bir yalan makinesi değildir. Cinsiyet hormonları, karaciğer ve böbrek fonksiyonları, prolaktin ve tam kan sayımı farklı şeylere işaret eder; tek bir anormal sonuç susuzluktan, uykudan, başka ilaçlardan ya da hastalıktan da kaynaklanabilir. Kendinize “bir kez kusarsam sorun kalmaz” demeyin.',
                },
                {
                    type: 'p',
                    text: 'Okul sağlık taramaları (üniversite sınavı için yapılan sağlık kontrolleri dahil) yere göre değişir. Yaygın maddeler boy ve kilo, tansiyon, görme, kalp ve akciğer dinlemesi, omurga ve uzuvlar ve akciğer röntgenidir; bazı yerler karaciğer fonksiyonu ya da tam kan sayımı ekler. Cinsiyet hormonları rutin değildir. “Kan aldılar” “hormonlara baktılar” demek değildir.',
                },
                {
                    type: 'p',
                    text: 'Gerçekten bir hormon testi yapılıyorsa: önce neye bakılacağını, nedenini, sonuçları kimin göreceğini, sonuçların yalnızca bir veliye ya da doktora verilip verilemeyeceğini, gizlilik koruması isteyip isteyemeyeceğinizi ve testin ertelenip ertelenemeyeceğini ya da başka bir hastaneye alınıp alınamayacağını sorun. Doktordan açıklama isteyebilir ve ikinci bir görüş talep edebilirsiniz.',
                },
                {
                    type: 'p',
                    text: 'Ertelemeye karar verirseniz: en az kötü şiddetsiz yol, muayene alanından normal biçimde ayrılmak ve zaman kazanmak için “Tuvalete gitmem gerek” ya da “Kendimi iyi hissetmiyorum” demektir; bir süre sınırı koyun, kendinizi bir yere kilitlemeyin, telefonunuzu kapatıp ortadan kaybolmayın ve ortalık boşalana kadar saklanmayın. Bulunduğunda kimseyle yüzleşmeyin; önceden belirlediğiniz bir cümleyi kullanın: “Korkuyorum”, “Kendimi iyi hissetmiyorum”, “Başka bir gün yapmak istiyorum” ya da “Önce güvendiğim biriyle iletişime geçmek istiyorum.” Bu yalnızca bir kez erteler; bir sonraki sefer yine gelecektir ve gözetim artabilir.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Kendinizi kusturmayın. Kusmak zaten emilmiş hormonları çıkaramaz; enjeksiyon ya da jel için işe yaramaz; kusma ve susuzluk karaciğer enzimlerinin, kreatininin ve elektrolit düzeylerinin anormal çıkmasına ve daha fazla teste yol açabilir; riskleri arasında aspirasyon, yemek borusu yırtılmaları, düşük potasyum ve aritmi vardır. “Normal görünmek” için ilacınızı kendi başınıza bırakmayın ya da dozunu değiştirmeyin.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Göğüs bağlamayı bir örtü olarak kullanmayın. Bir beden muayenesi onu çıkarmanızı gerektirebilir; uzun süreli bağlama nefes almayı, kaburgaları ve cildi etkileyebilir; elastik bandaj ve bant daha tehlikelidir. Bağlamanız gerekiyorsa bedeninize uygun bir binder kullanın, süreyi sınırlayın ve ağrı ya da nefes darlığında hemen bırakın.',
                },
                {
                    type: 'p',
                    text: 'Sonuçlar çoktan çıktıysa ya da aileniz öğrendiyse: önce kimin ve ne kadarını bildiğini doğrulayın; raporu kapmayın ya da değiştirmeyin; sizinle birlikte açıklaması için bir doktor, sosyal hizmet uzmanı ya da güvendiğiniz bir yetişkin bulun; kısa bir cümle hazırlayın; aile içi şiddet riski varsa önce bir güvenlik planı yapın ve eve tek başınıza gitmeyin.',
                },
                {
                    type: 'p',
                    text: 'Zorla “dönüştürme” ya da “internet bağımlılığını düzeltme”: bunlar meşru tıbbi bakım değildir. Tehlike işaretleri telefonlara ve kimliklere el konulması, iletişimin kısıtlanması, fiziksel ceza, ziyaretçilerin engellenmesi, “hatanı kabul et” diye dayatılması ve bir tanı ya da tedavi planı vermeyi reddetmektir. Bunlarla karşılaşırsanız önce fiziksel güvenliğinizi koruyun ve doğrudan karşı koymayın; kanıtları saklayın; güvendiğiniz birine konumunuzu ve haberleşme saatinizi söyleyin; kapı açıksa ve dışarıda biri sizi karşılayabilecekse ancak o zaman ayrılmayı düşünün; tek başınıza yürüyerek kaçmayın ve güvendiğiniz yetişkinlerle iletişimi kesmeyin.',
                },
                {
                    type: 'p',
                    text: 'MEKT (modifiye elektrokonvülsif tedavi), belirli ağır ruhsal hastalıklar için anestezi altında yapılan tıbbi bir işlemdir; “trans olmanın tedavisi” değildir. Asıl sormanız gerekenler şunlardır: tanının dayanağı ne, ayırıcı tanı yapıldı mı, endikasyon ne, alternatifler neler, bilgilendirilmiş onamı kim imzaladı ve bellek etkileri dahil yan etkiler neler. Zorlanıyorsanız tıbbi kaydı ve bilgilendirilmiş onam formunu saklayın ve ikinci bir görüş, hukuki yardım ya da sağlık otoritesine başvurun.',
                },
                {
                    type: 'p',
                    text: 'Bir psikiyatristle görüşmek (“sınamak” değil): doğrudan sorun: “Kaç trans danışanla çalıştınız? WPATH ya da ICD-11 kullanıyor musunuz? Cinsiyet uyumsuzluğunu psikozdan nasıl ayırıyorsunuz? Tanıya katılmazsam bunu nasıl ele alırsınız? Trans olmayı başlı başına bir sanrı olarak mı görüyorsunuz?” Tehlike işaretleri: trans olmayı bir hastalık olarak görmek, tanıyı açıklamayı reddetmek, uymazsanız EKT ile tehdit etmek, “gerçekten trans olduğunuzu kanıtlamanızı” istemek ve baş başa konuşmanıza izin vermemek.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'İntihar ya da kendinize zarar verme riskiniz varsa önce onu ele alın; yalnızca “kaydınızı temiz tutmak” için saklamayın. Zorlayıcı tedavi korkusu gerçektir ama ağır belirtileri saklamak sizi daha büyük tehlikeye sokabilir.',
                },
            ],
        },
        {
            id: 'extended-high-threat-exposure',
            title: 'İfşadan sonra: ilk 72 saat ve ilk ay',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'İfşanın kendisi son değildir; sonrasında gelen zincirleme tepkiler öyledir. İlk amaç “her şeyi açıkça anlatmak” değil, “yayılmayı durdurmak, fiziksel güvenliği sağlamak ve müttefik bulmak”tır.',
                },
                {
                    type: 'p',
                    text: 'İlk 72 saat içinde: sızıntının kapsamını doğrulayın (kim gördü, ekran görüntüleri var mı, iletildi mi); yeni paylaşımlara ara verin; herkese açık bilgileri en aza indirin; profil resminizi, kullanıcı adınızı ve parolalarınızı değiştirin; cihazlarınızı ve hesaplarınızı kontrol edin; güvendiğiniz 1–2 kişiye söyleyin; yorumları tek başınıza okuyup durmayın.',
                },
                {
                    type: 'p',
                    text: 'Kime ne söylemeli: hemen ailenize ya da okulunuza söylemeyecek kişileri önceleyin; “Yargılanmaya değil, yardıma ihtiyacım var” diye başlayın; yalnızca gerekli bilgiyi verin; somut bir şey yapıp yapamayacaklarını sorun (size eşlik etmek, kalacak yer vermek, mesaj iletmek, polisi aramak).',
                },
                {
                    type: 'p',
                    text: 'Kanıt: ekran görüntüleri, ekran kayıtları, bağlantılar, saatler ve hesap kimlikleri; düzenlemeyin; şifreli yedekleyin; adalet istemek için herkese açık paylaşmayın.',
                },
                {
                    type: 'p',
                    text: 'İlk ay: okulda, evde, işte ve tıbbi bakımda sonrasıyla ilgilenin; evde şiddet riski varsa bir güvenlik planı yapın (kimlik, ilaç, para, yedek telefon, geçici kalacak yer); okul değiştirmeyi, taşınmayı ya da iş değiştirmeyi düşünebilirsiniz ama önce maliyeti ve riski değerlendirin; geri dönüşü olmayan kararları dürtüsel olarak vermeyin.',
                },
                {
                    type: 'p',
                    text: 'Reşit olmayanlar ve yetişkinler: “hayatı baştan kurmak” reşit olmayanlar için genellikle gerçekçi değildir ve polisi aramak ya da kayıp ihbarı yapılması sizi daha büyük tehlikeye sokabilir; güvendiğiniz yetişkinleri, sosyal hizmet uzmanlarını, hukuki yardımı ve geçici barınağı önceleyin. Taşınan yetişkinlerin de parayı, işi, belgeleri ve tıbbi bakımın sürekliliğini düşünmesi gerekir.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Yalnızca “iyi olduğunuzu kanıtlamak” için karşınızdakiyle yüzleşmeyin, kavga etmeyin ya da kişisel bilgilerini ifşa etmeyin. İfşadan sonra öfke normaldir ama misilleme genellikle riski yeniden size getirir.',
                },
            ],
        },
        {
            id: 'extended-high-threat-circle',
            title: 'Güvendiğiniz küçük bir çevreniz varsa',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Küçük bir çevre bilgi, geçici barınak, eşlik, borç ve mesaj iletme sağlayabilir ama riski de bir yerde toplar. İlkeler: güven kademeli olmalı, para az olmalı, kayıtlar en az olmalı ve kararlar geri alınabilir olmalı.',
                },
                {
                    type: 'ul',
                    items: [
                        'Güven merdiveni: düşük riskli şeylerle başlayın (dinlemek, sizinle birlikte bir telefon görüşmesi yapmak), sonra orta riskli şeylere geçin (küçük bir miktar borç vermek, bir paket teslim almak) ve ancak ondan sonra yüksek riskli şeylere (adresinizi, gerçek kimliğinizi, mali durumunuzu bilmek).',
                        'Para: küçük tutarlar, kaybetmeyi göze alabileceğiniz para ve borç mu hediye mi olduğunu yazın; tüm paranızı tek bir kişiye vermeyin; büyük tutarlar için çoklu imza ya da şeffaf defterler kullanın; “dayanışma” adı altında kayıtsız para toplamayın.',
                        'Bilgi: yalnızca bilmesi gerekenlere söyleyin; büyük bir grup kurmayın; sohbet kayıtlarını düzenli olarak temizleyin; tüm sırları tek bir kişinin eline vermeyin.',
                        'Güvenlik: düzenli haberleşme, parola kelimeler ve acil durum kişileri üzerinde anlaşın; birbirinizin sınırlarını bilin; biri tehdit edildiğinde köstebek avına değil, önce o kişiyi korumaya odaklanın.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Sahte “karşılıklı tanıklık” organize etmeyin, belge sahteciliği yapmayın ve şiddetle misilleme yapmayın. Bunlar küçük bir çevreyi suç ortaklığına dönüştürür; biri zorlanırsa herkes daha büyük tehlikeye girer.',
                },
                {
                    type: 'p',
                    text: 'Başka birine yardım ediyorsanız: önce “Şu an güvende misin? Neye ihtiyacın var?” diye sorun. Onun yerine karar vermeyin; yerine getiremeyeceğiniz sözler vermeyin; reşit olmayanlar, şiddet ya da tıbbi bakım söz konusuysa profesyonel kuruluşları işin içine katın.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Bu bölüm bir örgütlenme kılavuzu değildir. Bilgi havuzları, dayanışma fonları ve bölgeler arası ağlar hukuki, mali ve güvenlik incelemesi gerektirir; bu olmadan yapmayın.',
                },
            ],
        },
    ],
};

export default TR;
