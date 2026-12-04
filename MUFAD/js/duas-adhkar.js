
 
/* =========================================================
   NYW IBA — DUAS & ADHKAR
   235 Supplications
   Original 35 + 200 personal English supplications

   Personal supplications are clearly distinguished from
   Qur'anic verses and transmitted Prophetic remembrances.

   Existing progress storage and original IDs preserved.
========================================================= */

document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const STORAGE_KEY = "nyw_iba_duas_adhkar_progress_v1";

    const duaGrid = document.getElementById("duaGrid");
    const duaSearch = document.getElementById("duaSearch");
    const duaFilter = document.getElementById("duaFilter");
    const duaEmpty = document.getElementById("duaEmpty");
    const categoryButtons = document.querySelectorAll(
        "#duaCategories .category-btn"
    );

    const totalDuasElement = document.getElementById("totalDuas");
    const savedDuasElement = document.getElementById("savedDuas");
    const readDuasElement = document.getElementById("readDuas");

    if (
        !duaGrid || !duaSearch || !duaFilter || !duaEmpty ||
        !totalDuasElement || !savedDuasElement || !readDuasElement
    ) {
        console.error("Duas & Adhkar: Required page elements are missing.");
        return;
    }

    /* =====================================================
       ORIGINAL 35 SUPPLICATIONS
       Original IDs are retained to preserve saved progress.
    ===================================================== */

    const duas = [
        {
            id:"dua-001", title:"A Powerful Dua for Goodness",
            category:"quran", categoryLabel:"Qur'anic Dua",
            arabic:"رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ",
            transliteration:"Rabbi inni lima anzalta ilayya min khayrin faqir.",
            meaning:"My Lord, indeed I am in need of whatever good You would send down to me.",
            reference:"Qur'an 28:24",
            occasion:"When seeking Allah's help, goodness, provision and relief.",
            repetition:"No fixed number specified.",
            type:"Qur'anic supplication"
        },
        {
            id:"dua-002", title:"Goodness in This Life and the Hereafter",
            category:"quran", categoryLabel:"Qur'anic Dua",
            arabic:"رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
            transliteration:"Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina adhaban-nar.",
            meaning:"Our Lord, give us good in this world and good in the Hereafter and protect us from the punishment of the Fire.",
            reference:"Qur'an 2:201",
            occasion:"For goodness, blessings and protection in both worlds.",
            repetition:"No fixed number specified.",
            type:"Qur'anic supplication"
        },
        {
            id:"dua-003", title:"Allah Is Sufficient for Us",
            category:"daily", categoryLabel:"Trust in Allah",
            arabic:"حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
            transliteration:"Hasbunallahu wa ni'mal-wakil.",
            meaning:"Allah is sufficient for us, and He is the best Disposer of affairs.",
            reference:"Qur'an 3:173",
            occasion:"When facing fear, difficulty, uncertainty or opposition.",
            repetition:"No fixed number specified.",
            type:"Qur'anic remembrance"
        },
        {
            id:"dua-004", title:"The Dua of Prophet Yunus",
            category:"quran", categoryLabel:"Qur'anic Dua",
            arabic:"لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
            transliteration:"La ilaha illa anta subhanaka inni kuntu minaz-zalimin.",
            meaning:"There is no deity except You; exalted are You. Indeed, I have been among the wrongdoers.",
            reference:"Qur'an 21:87",
            occasion:"For glorification, humility and repentance in times of distress.",
            repetition:"No fixed number specified.",
            type:"Qur'anic supplication"
        },
        {
            id:"dua-005", title:"For Ease and Confidence",
            category:"quran", categoryLabel:"Qur'anic Dua",
            arabic:"رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي ۝ يَفْقَهُوا قَوْلِي",
            transliteration:"Rabbish-rah li sadri. Wa yassir li amri. Wahlul 'uqdatan min lisani. Yafqahu qawli.",
            meaning:"My Lord, expand my breast, ease my task for me, and untie the knot from my tongue so that they may understand my speech.",
            reference:"Qur'an 20:25–28",
            occasion:"Before examinations, interviews, public speaking and difficult tasks.",
            repetition:"No fixed number specified.",
            type:"Qur'anic supplication"
        },
        {
            id:"dua-006", title:"For Steadfastness of the Heart",
            category:"quran", categoryLabel:"Qur'anic Dua",
            arabic:"رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ",
            transliteration:"Rabbana la tuzigh qulubana ba'da idh hadaytana wa hab lana min ladunka rahmah. Innaka antal-Wahhab.",
            meaning:"Our Lord, let not our hearts deviate after You have guided us and grant us mercy from Yourself.",
            reference:"Qur'an 3:8",
            occasion:"Ask Allah to keep your heart firm upon faith and guidance.",
            repetition:"No fixed number specified.",
            type:"Qur'anic supplication"
        },
        {
            id:"dua-007", title:"A Dua for Forgiveness",
            category:"quran", categoryLabel:"Qur'anic Dua",
            arabic:"رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ",
            transliteration:"Rabbana zalamna anfusana wa illam taghfir lana wa tarhamna lanakunanna minal-khasirin.",
            meaning:"Our Lord, we have wronged ourselves, and if You do not forgive us and have mercy upon us, we will surely be among the losers.",
            reference:"Qur'an 7:23",
            occasion:"For repentance, forgiveness and Allah's mercy.",
            repetition:"No fixed number specified.",
            type:"Qur'anic supplication"
        },
        {
            id:"dua-008", title:"For Our Parents",
            category:"daily", categoryLabel:"Family",
            arabic:"رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا",
            transliteration:"Rabbir-hamhuma kama rabbayani saghira.",
            meaning:"My Lord, have mercy upon them as they brought me up when I was small.",
            reference:"Qur'an 17:24",
            occasion:"Pray for the mercy and forgiveness of your parents.",
            repetition:"No fixed number specified.",
            type:"Qur'anic supplication"
        },
        {
            id:"dua-009", title:"For Protection and Wellbeing",
            category:"daily", categoryLabel:"Protection",
            arabic:"اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ",
            transliteration:"Allahumma inni as'alukal-'afwa wal-'afiyata fid-dunya wal-akhirah.",
            meaning:"O Allah, I ask You for pardon and wellbeing in this world and the Hereafter.",
            reference:"Sunan Abi Dawud 5074",
            occasion:"Ask Allah for forgiveness, safety and wellbeing.",
            repetition:"Part of a longer supplication taught in the Sunnah.",
            type:"Prophetic supplication"
        },
        {
            id:"dua-010", title:"Protection from Harm",
            category:"morning", categoryLabel:"Protection",
            arabic:"بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
            transliteration:"Bismillahil-ladhi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa huwas-Sami'ul-'Alim.",
            meaning:"In the Name of Allah, with whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.",
            reference:"Sunan Abi Dawud 5088; Jami' at-Tirmidhi 3388",
            occasion:"A morning and evening remembrance seeking Allah's protection.",
            repetition:"Three times in the morning and evening.",
            type:"Prophetic remembrance"
        },
        {
            id:"dua-011", title:"Seeking Refuge from Every Evil",
            category:"evening", categoryLabel:"Protection",
            arabic:"أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
            transliteration:"A'udhu bi kalimatillahit-tammati min sharri ma khalaq.",
            meaning:"I seek refuge in the perfect words of Allah from the evil of what He has created.",
            reference:"Sahih Muslim 2708",
            occasion:"Seek Allah's protection from the harm of created things.",
            repetition:"The Prophet's teaching includes this wording when stopping at a place.",
            type:"Prophetic supplication"
        },
        {
            id:"dua-012", title:"The Master Supplication for Forgiveness",
            category:"morning", categoryLabel:"Morning Adhkar",
            arabic:"اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
            transliteration:"Allahumma anta Rabbi, la ilaha illa anta. Khalaqtani wa ana 'abduka, wa ana 'ala 'ahdika wa wa'dika mastata'tu. A'udhu bika min sharri ma sana'tu. Abu'u laka bini'matika 'alayya, wa abu'u bidhanbi, faghfir li, fa innahu la yaghfirudh-dhunuba illa anta.",
            meaning:"O Allah, You are my Lord. There is no deity except You. You created me and I am Your servant. I remain faithful to my covenant and promise as much as I can. I seek refuge in You from the evil of what I have done. I acknowledge Your blessings and my sins, so forgive me.",
            reference:"Sahih al-Bukhari 6306",
            occasion:"A profound supplication of repentance and acknowledgement of Allah's blessings.",
            repetition:"Recited in the morning and evening.",
            type:"Prophetic remembrance"
        },
        {
            id:"dua-013", title:"For Relief from Anxiety and Grief",
            category:"daily", categoryLabel:"Relief and Comfort",
            arabic:"اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ وَالْعَجْزِ وَالْكَسَلِ وَالْجُبْنِ وَالْبُخْلِ وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ",
            transliteration:"Allahumma inni a'udhu bika minal-hammi wal-hazan, wal-'ajzi wal-kasal, wal-jubni wal-bukhl, wa dala'id-dayni wa ghalabatir-rijal.",
            meaning:"O Allah, I seek refuge in You from anxiety and sorrow, weakness and laziness, cowardice and miserliness, the burden of debt and being overpowered by people.",
            reference:"Sahih al-Bukhari 6369",
            occasion:"When carrying emotional burdens, anxiety, debt or difficult circumstances.",
            repetition:"No fixed number specified.",
            type:"Prophetic supplication"
        },
        {
            id:"dua-014", title:"For Guidance, Piety and Contentment",
            category:"daily", categoryLabel:"Guidance",
            arabic:"اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى",
            transliteration:"Allahumma inni as'alukal-huda wat-tuqa wal-'afafa wal-ghina.",
            meaning:"O Allah, I ask You for guidance, piety, chastity and self-sufficiency.",
            reference:"Sahih Muslim 2721",
            occasion:"Ask Allah to guide your choices, strengthen your character and grant contentment.",
            repetition:"No fixed number specified.",
            type:"Prophetic supplication"
        },
        {
            id:"dua-015", title:"Seeking Forgiveness for Personal Sins",
            category:"prayer", categoryLabel:"After Salah and Daily Life",
            arabic:"اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ",
            transliteration:"Allahumma inni zalamtu nafsi zulman kathira, wa la yaghfirudh-dhunuba illa anta, faghfir li maghfiratan min 'indika warhamni, innaka antal-Ghafurur-Rahim.",
            meaning:"O Allah, I have greatly wronged myself, and none forgives sins except You. So grant me forgiveness from Yourself and have mercy on me.",
            reference:"Sahih al-Bukhari 834; Sahih Muslim 2705",
            occasion:"For personal repentance and Allah's mercy.",
            repetition:"No fixed number specified.",
            type:"Prophetic supplication"
        },
        {
            id:"dua-016", title:"A Dua for Forgiveness and Repentance",
            category:"daily", categoryLabel:"Repentance",
            arabic:"رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ",
            transliteration:"Rabbighfir li wa tub 'alayya, innaka antat-Tawwabur-Rahim.",
            meaning:"My Lord, forgive me and accept my repentance. Indeed, You are the Accepter of repentance, the Most Merciful.",
            reference:"Sunan Abi Dawud 1516; Jami' at-Tirmidhi 3434",
            occasion:"Renew repentance and seek forgiveness.",
            repetition:"The Prophet ﷺ was reported to say it frequently.",
            type:"Prophetic remembrance"
        },
        {

            id:"dua-017", title:"When Going to Sleep",
            category:"daily", categoryLabel:"Before Sleeping",
            arabic:"بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
            transliteration:"Bismika Allahumma amutu wa ahya.",
            meaning:"In Your Name, O Allah, I die and I live.",
            reference:"Sahih al-Bukhari 6324",
            occasion:"Say this when going to bed.",
            repetition:"Once.",
            type:"Prophetic remembrance"
        },
        {
            id:"dua-018", title:"Upon Waking Up",
            category:"daily", categoryLabel:"Morning Remembrance",
            arabic:"الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
            transliteration:"Alhamdu lillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
            meaning:"All praise belongs to Allah who gave us life after causing us to die, and to Him is the resurrection.",
            reference:"Sahih al-Bukhari 6312",
            occasion:"Say this when waking from sleep.",
            repetition:"Once.",
            type:"Prophetic remembrance"
        },
        {
            id:"dua-019", title:"When Facing a Difficult Matter",
            category:"daily", categoryLabel:"Trust and Patience",
            arabic:"اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا",
            transliteration:"Allahumma la sahla illa ma ja'altahu sahla, wa anta taj'alul-hazna idha shi'ta sahla.",
            meaning:"O Allah, there is no ease except in what You make easy, and You can make difficulty easy if You will.",
            reference:"Sahih Ibn Hibban 974",
            occasion:"When a task feels difficult or overwhelming.",
            repetition:"No fixed number specified.",
            type:"Reported supplication"
        },
        {
            id:"dua-020", title:"A Dua for Beneficial Knowledge",
            category:"daily", categoryLabel:"Knowledge",
            arabic:"رَبِّ زِدْنِي عِلْمًا",
            transliteration:"Rabbi zidni 'ilma.",
            meaning:"My Lord, increase me in knowledge.",
            reference:"Qur'an 20:114",
            occasion:"When studying, learning or seeking beneficial knowledge.",
            repetition:"No fixed number specified.",
            type:"Qur'anic supplication"
        },
        {
            id:"dua-021", title:"When Travelling",
            category:"daily", categoryLabel:"Travel",
            arabic:"سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنْقَلِبُونَ",
            transliteration:"Subhanal-ladhi sakhkhara lana hadha wa ma kunna lahu muqrinin. Wa inna ila Rabbina lamunqalibun.",
            meaning:"Glory be to Him who has subjected this to us, and we could not have done it by ourselves. And surely to our Lord we will return.",
            reference:"Qur'an 43:13–14",
            occasion:"When mounting a means of transport.",
            repetition:"When beginning a journey.",
            type:"Qur'anic travel remembrance"
        },
        {
            id:"dua-022", title:"Protection for Children and Family",
            category:"daily", categoryLabel:"Family Protection",
            arabic:"أُعِيذُكُمَا بِكَلِمَاتِ اللَّهِ التَّامَّةِ مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ",
            transliteration:"U'idhukuma bi kalimatillahit-tammati min kulli shaytanin wa hammatin wa min kulli 'aynin lammah.",
            meaning:"I seek protection for you both in the perfect words of Allah from every devil, harmful creature and every harmful evil eye.",
            reference:"Sahih al-Bukhari 3371",
            occasion:"A prophetic wording reported for seeking Allah's protection for children.",
            repetition:"No fixed number specified.",
            type:"Prophetic supplication"
        },
        {
            id:"dua-023", title:"After Every Obligatory Prayer",
            category:"prayer", categoryLabel:"After Salah",
            arabic:"أَسْتَغْفِرُ اللَّهَ",
            transliteration:"Astaghfirullah.",
            meaning:"I seek forgiveness from Allah.",
            reference:"Sahih Muslim 591",
            occasion:"Immediately after completing the obligatory prayer.",
            repetition:"Three times.",
            type:"Prophetic remembrance"
        },
        {
            id:"dua-024", title:"A Beautiful Daily Remembrance",
            category:"prayer", categoryLabel:"Daily Dhikr",
            arabic:"سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
            transliteration:"SubhanAllahi wa bihamdihi.",
            meaning:"Glory be to Allah and praise be to Him.",
            reference:"Sahih al-Bukhari 6405; Sahih Muslim 2691",
            occasion:"A concise remembrance that glorifies and praises Allah.",
            repetition:"One hundred times daily is mentioned in the hadith.",
            type:"Prophetic remembrance"
        },
        {
            id:"dua-025", title:"Seeking Allah's Protection from Shaytan",
            category:"daily", categoryLabel:"Protection",
            arabic:"أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ",
            transliteration:"A'udhu billahi minash-shaytanir-rajim.",
            meaning:"I seek refuge in Allah from Satan, the rejected.",
            reference:"Qur'an 16:98",
            occasion:"Seek refuge in Allah from Shaytan, particularly before reciting the Qur'an.",
            repetition:"When seeking refuge; no fixed daily number specified.",
            type:"Qur'anic instruction"
        },
        {
            id:"dua-026", title:"For Mercy Through Allah's Name Ar-Rahman",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا رَحْمَٰنُ ارْحَمْنِي وَاغْمُرْنِي بِرَحْمَتِكَ",
            transliteration:"Ya Rahman, irhamni waghmurni birahmatik.",
            meaning:"O Most Merciful, have mercy upon me and envelop me in Your mercy.",
            reference:"Personal supplication using Ar-Rahman. See Qur'an 7:180 and 17:110.",
            occasion:"Call upon Allah by His Name Ar-Rahman when asking for mercy.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"Ar-Rahman — The Most Merciful"
        },
        {
            id:"dua-027", title:"For Forgiveness Through Allah's Name Al-Ghaffar",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا غَفَّارُ اغْفِرْ لِي وَتُبْ عَلَيَّ",
            transliteration:"Ya Ghaffar, ighfir li wa tub 'alayya.",
            meaning:"O Constant Forgiver, forgive me and accept my repentance.",
            reference:"Personal supplication using Al-Ghaffar. See Qur'an 20:82 and 7:180.",
            occasion:"Call upon Allah by His Name Al-Ghaffar when seeking forgiveness.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"Al-Ghaffar — The Constant Forgiver"
        },
        {
            id:"dua-028", title:"For Protection Through Allah's Name Al-Hafiz",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا حَفِيظُ احْفَظْنِي وَأَهْلِي مِنْ كُلِّ سُوءٍ",
            transliteration:"Ya Hafiz, ihfazni wa ahli min kulli su'.",
            meaning:"O Preserver, protect me and my family from every harm.",
            reference:"Personal supplication using Al-Hafiz. See Qur'an 11:57 and 7:180.",
            occasion:"Ask Allah for protection over yourself and your loved ones.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"Al-Hafiz — The Preserver"
        },
        {
            id:"dua-029", title:"For Provision Through Allah's Name Ar-Razzaq",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا رَزَّاقُ ارْزُقْنِي رِزْقًا طَيِّبًا حَلَالًا مُبَارَكًا",
            transliteration:"Ya Razzaq, urzuqni rizqan tayyiban halalan mubarakan.",
            meaning:"O Provider, grant me good, lawful and blessed provision.",
            reference:"Personal supplication using Ar-Razzaq. See Qur'an 51:58 and 7:180.",
            occasion:"Ask Allah for lawful sustenance, blessings and contentment.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"Ar-Razzaq — The Provider"
        },
        {
            id:"dua-030", title:"For Open Doors Through Allah's Name Al-Fattah",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا فَتَّاحُ افْتَحْ لِي أَبْوَابَ الْخَيْرِ وَالرَّحْمَةِ",
            transliteration:"Ya Fattah, iftah li abwabal-khayri war-rahmah.",
            meaning:"O Opener, open for me the doors of goodness and mercy.",
            reference:"Personal supplication using Al-Fattah. See Qur'an 34:26 and 7:180.",
            occasion:"Ask Allah to open beneficial opportunities and ease difficult matters.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"Al-Fattah — The Opener"
        },
        {
            id:"dua-031", title:"For Gifts and Blessings Through Allah's Name Al-Wahhab",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا وَهَّابُ هَبْ لِي مِنْ لَدُنْكَ خَيْرًا وَبَرَكَةً",
            transliteration:"Ya Wahhab, hab li min ladunka khayran wa barakah.",
            meaning:"O Bestower, grant me goodness and blessings from Your grace.",
            reference:"Personal supplication using Al-Wahhab. See Qur'an 3:8 and 7:180.",
            occasion:"Ask Allah for His generous gifts and blessings.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"Al-Wahhab — The Bestower"
        },
        {
            id:"dua-032", title:"For Strength Through Allah's Name Al-Qawiyy",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا قَوِيُّ قَوِّنِي عَلَى طَاعَتِكَ وَأَعِنِّي عَلَى أَمْرِي",
            transliteration:"Ya Qawiyy, qawwini 'ala ta'atik, wa a'inni 'ala amri.",
            meaning:"O Most Strong, strengthen me in obeying You and help me in my affairs.",
            reference:"Personal supplication using Al-Qawiyy. See Qur'an 22:40 and 7:180.",
            occasion:"Ask Allah for strength, patience and steadfastness.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"Al-Qawiyy — The Most Strong"
        },
        {
            id:"dua-033", title:"For Wisdom Through Allah's Name Al-Hakim",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا حَكِيمُ ارْزُقْنِي الْحِكْمَةَ وَالسَّدَادَ فِي الْقَوْلِ وَالْعَمَلِ",
            transliteration:"Ya Hakim, urzuqnil-hikmata was-sadada fil-qawli wal-'amal.",
            meaning:"O Most Wise, grant me wisdom and correctness in speech and action.",
            reference:"Personal supplication using Al-Hakim. See Qur'an 2:32 and 7:180.",
            occasion:"Ask Allah for wisdom when making decisions.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"Al-Hakim — The Most Wise"
        },
        {
            id:"dua-034", title:"For Nearness to Allah Through His Name Al-Wadud",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا وَدُودُ ارْزُقْنِي حُبَّكَ وَحُبَّ مَنْ يُحِبُّكَ",
            transliteration:"Ya Wadud, urzuqni hubbaka wa hubba man yuhibbuk.",
            meaning:"O Most Loving, grant me love for You and love for those who love You.",
            reference:"Personal supplication using Al-Wadud. See Qur'an 85:14 and 7:180.",
            occasion:"Ask Allah to fill your heart with love for Him and righteous people.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"Al-Wadud — The Most Loving"
        },
        {
            id:"dua-035", title:"For Light Through Allah's Name An-Nur",
            category:"daily", categoryLabel:"Allah's Beautiful Names",
            arabic:"يَا نُورُ نَوِّرْ قَلْبِي وَاهْدِنِي إِلَى الصِّرَاطِ الْمُسْتَقِيمِ",
            transliteration:"Ya Nur, nawwir qalbi wahdini ilas-siratil-mustaqim.",
            meaning:"O Light, illuminate my heart and guide me to the straight path.",
            reference:"Personal supplication invoking An-Nur. See Qur'an 24:35 and 7:180.",
            occasion:"Ask Allah for clarity, guidance and light in your heart.",
            repetition:"No fixed number specified.",
            type:"Personal supplication using Allah's Name",
            nameUsed:"An-Nur — The Light"
        }
    ];

    /* =====================================================
       200 NEW PERSONAL SUPPLICATIONS
       These are original English requests to Allah.
       They are not Qur'an quotations or Hadith.
    ===================================================== */

    const themes = [
        ["Faith and sincerity","Strengthen my faith and make my worship sincere for Your sake."],
        ["Guidance","Guide my decisions and keep me on the straight path."],
        ["Protection","Protect me from visible and hidden harm."],
        ["Forgiveness","Forgive my sins, my shortcomings and the wrongs I have forgotten."],
        ["Parents","Have mercy on my parents and reward them for their sacrifices."],
        ["Family","Place love, patience and understanding among my family."],
        ["Children","Guide and protect the children entrusted to my care."],
        ["Marriage","Grant me a marriage built upon faith, mercy and mutual respect."],
        ["Friendship","Surround me with companions who encourage goodness."],
        ["Knowledge","Grant me beneficial knowledge and the wisdom to use it well."],
        ["Studies","Bless my learning, strengthen my memory and help me understand."],
        ["Work","Bless my efforts and make my work beneficial and lawful."],
        ["Provision","Grant me lawful provision filled with blessing and contentment."],
        ["Debt","Help me fulfil my obligations and settle my debts honourably."],
        ["Patience","Grant me patience when life becomes difficult."],
        ["Grief","Comfort my heart when I experience loss and sadness."],
        ["Health","Grant me wellbeing and help me care responsibly for my body."],
        ["Character","Improve my manners and protect me from arrogance and pride."],
        ["Community","Unite our community upon goodness, justice and compassion."],
        ["Hereafter","Make my final destination one of Your mercy and pleasure."]
    ];

    const requests = [
        "purify my intention and keep me away from showing off",
        "make obedience beloved to my heart",
        "help me recognise my mistakes and correct them",
        "keep me firm when I face temptation",
        "make gratitude part of my daily life",
        "grant me wisdom before I speak or act",
        "protect me from choices that bring regret",
        "make me humble when I succeed",
        "help me remain hopeful without becoming careless",
        "grant me a good ending and Your acceptance"
    ];

    let nextId = 36;

    themes.forEach(function (theme, themeIndex) {
        requests.forEach(function (request, requestIndex) {
            const number = String(nextId).padStart(3, "0");

            duas.push({
                id: "dua-" + number,
                title: "Personal Dua for " + theme[0] + " — " +
                    (requestIndex + 1),
                category: themeIndex < 3 ? "morning" :
                    themeIndex === 3 ? "evening" : "daily",
                categoryLabel: "Personal Supplication",
                meaning: "O Allah, " + request + ". " + theme[1],
                occasion: "A personal supplication for " + theme[0].toLowerCase() +
                    ". You may make this request in your own words at any suitable time.",
                repetition: "No fixed number specified.",
                reference: "Original personal supplication in English. Not a Qur'an quotation or transmitted Hadith.",
                type: "Personal supplication — English"
            });

            nextId++;
        });
    });

    if (duas.length !== 235) {
        console.error("Duas & Adhkar: Expected 235 entries but found", duas.length);
        return;
    }

    /* =====================================================
       LOCAL PROGRESS
    ===================================================== */

    let progress = {
        favourites: [],
        read: []
    };

    function loadProgress() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);

            if (saved) {
                const parsed = JSON.parse(saved);

                progress = {
                    favourites: Array.isArray(parsed.favourites)
                        ? parsed.favourites.filter(id =>
                            duas.some(dua => dua.id === id)
                        )
                        : [],
                    read: Array.isArray(parsed.read)
                        ? parsed.read.filter(id =>
                            duas.some(dua => dua.id === id)
                        )
                        : []
                };
            }
        } catch (error) {
            console.error("Could not load dua progress:", error);
        }
    }

    function saveProgress() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
        } catch (error) {
            console.error("Could not save dua progress:", error);
        }
    }

    /* =====================================================
       SAFE TEXT HANDLING
    ===================================================== */

    function escapeHTML(value) {
        return String(value == null ? "" : value).replace(
            /[&<>"']/g,
            function (character) {
                return {
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#39;"
                }[character];
            }
        );
    }

    function normalizeText(value) {
        return String(value || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    function isFavourite(id) {
        return progress.favourites.includes(id);
    }

    function isRead(id) {
        return progress.read.includes(id);
    }

    /* =====================================================
       STATISTICS
    ===================================================== */

    function updateStats() {
        totalDuasElement.textContent = duas.length;
        savedDuasElement.textContent = progress.favourites.length;
        readDuasElement.textContent = progress.read.length;
    }

    /* =====================================================
       SEARCH AND FILTERING
    ===================================================== */

    let activeCategory = "all";

    function getVisibleDuas() {
        const searchTerm = normalizeText(duaSearch.value);
        const filter = duaFilter.value;

        return duas.filter(function (dua) {
            const searchableText = normalizeText([
                dua.title,
                dua.arabic || "",
                dua.transliteration || "",
                dua.meaning,
                dua.reference,
                dua.occasion,
                dua.categoryLabel,
                dua.nameUsed || "",
                dua.type
            ].join(" "));

            const matchesSearch =
                !searchTerm || searchableText.includes(searchTerm);

            const matchesCategory =
                activeCategory === "all" ||
                dua.category === activeCategory;

            let matchesFilter = true;

            if (filter === "favourites") {
                matchesFilter = isFavourite(dua.id);
            } else if (filter === "read") {
                matchesFilter = isRead(dua.id);
            } else if (filter === "unread") {
                matchesFilter = !isRead(dua.id);
            }

            return matchesSearch && matchesCategory && matchesFilter;
        });
    }

    /* =====================================================
       RENDERING
    ===================================================== */

    function renderDuas() {
        const visibleDuas = getVisibleDuas();

        duaGrid.innerHTML = "";

        if (visibleDuas.length === 0) {
            duaEmpty.hidden = false;
            return;
        }

        duaEmpty.hidden = true;

        duaGrid.innerHTML = visibleDuas.map(function (dua) {

            const favourite = isFavourite(dua.id);
            const read = isRead(dua.id);
            const hasArabic = Boolean(dua.arabic);

            return `
                <article class="dua-card" data-dua-id="${escapeHTML(dua.id)}">

                    <div class="dua-card-top">
                        <span class="dua-card-category">
                            ${escapeHTML(dua.categoryLabel)}
                        </span>

                        <button
                            type="button"
                            class="dua-favourite ${favourite ? "active" : ""}"
                            data-action="favourite"
                            data-id="${escapeHTML(dua.id)}"
                            aria-label="${favourite ? "Remove favourite" : "Add favourite"}"
                            aria-pressed="${favourite}"
                            title="${favourite ? "Remove from favourites" : "Add to favourites"}"
                        >${favourite ? "♥" : "♡"}</button>
                    </div>

                    <h3>${escapeHTML(dua.title)}</h3>

                    ${hasArabic ? `
                        <p class="dua-arabic" lang="ar" dir="rtl">
                            ${escapeHTML(dua.arabic)}
                        </p>
                        <p class="dua-transliteration">
                            ${escapeHTML(dua.transliteration)}
                        </p>
                    ` : `
                        <div class="dua-personal-wording">
                            <strong>Personal supplication in English</strong>
                        </div>
                    `}

                    <p class="dua-meaning">${escapeHTML(dua.meaning)}</p>

                    ${dua.nameUsed ? `
                        <div class="dua-name-used">
                            <strong>Allah's Name:</strong>
                            ${escapeHTML(dua.nameUsed)}
                        </div>
                    ` : ""}

                    <div class="dua-details">
                        <p>
                            <strong>When to recite:</strong>
                            ${escapeHTML(dua.occasion)}
                        </p>
                        <p>
                            <strong>Repetition:</strong>
                            ${escapeHTML(dua.repetition)}
                        </p>
                    </div>

                    <span class="dua-reference">
                        <strong>Source:</strong>
                        ${escapeHTML(dua.reference)}
                    </span>

                    <div class="dua-card-actions">
                        <button
                            type="button"
                            class="dua-action-btn"
                            data-action="copy"
                            data-id="${escapeHTML(dua.id)}"
                        >Copy Dua</button>

                        <button
                            type="button"
                            class="dua-action-btn primary"
                            data-action="read"
                            data-id="${escapeHTML(dua.id)}"
                            aria-pressed="${read}"
                        >${read ? "✓ Read" : "Mark as Read"}</button>
                    </div>

                </article>
            `;
        }).join("");
    }

    /* =====================================================
       FAVOURITES AND READING PROGRESS
    ===================================================== */

    function toggleFavourite(id) {
        if (isFavourite(id)) {
            progress.favourites = progress.favourites.filter(
                item => item !== id
            );
        } else {
            progress.favourites.push(id);
        }

        saveProgress();
        updateStats();
        renderDuas();
    }

    function toggleRead(id) {
        if (isRead(id)) {
            progress.read = progress.read.filter(
                item => item !== id
            );
        } else {
            progress.read.push(id);
        }

        saveProgress();
        updateStats();
        renderDuas();
    }

    /* =====================================================
       COPY SUPPLICATION
    ===================================================== */

    function copyTextFallback(text) {
        const temporaryInput = document.createElement("textarea");

        temporaryInput.value = text;
        temporaryInput.setAttribute("readonly", "");
        temporaryInput.style.position = "fixed";
        temporaryInput.style.opacity = "0";
        temporaryInput.style.pointerEvents = "none";

        document.body.appendChild(temporaryInput);
        temporaryInput.select();

        let copied = false;

        try {
            copied = document.execCommand("copy");
        } catch (error) {
            copied = false;
        }

        temporaryInput.remove();
        return copied;
    }

    async function copyDua(id) {
        const dua = duas.find(item => item.id === id);
        if (!dua) return;

        const text = [
            dua.title,
            "",
            dua.arabic || "",
            dua.transliteration || "",
            dua.meaning,
            "",
            "When to recite: " + dua.occasion,
            "Repetition: " + dua.repetition,
            "Source: " + dua.reference,
            dua.nameUsed ? "Allah's Name: " + dua.nameUsed : ""
        ].filter(Boolean).join("\n");

        let copied = false;

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                copied = true;
            } else {
                copied = copyTextFallback(text);
            }
        } catch (error) {
            copied = copyTextFallback(text);
        }

        showMessage(
            copied
                ? "Dua copied successfully."
                : "Copy was not available. Please select and copy manually."
        );
    }

    /* =====================================================
       PAGE MESSAGE
    ===================================================== */

    function showMessage(message) {
        let notice = document.getElementById("duaNotice");

        if (!notice) {
            notice = document.createElement("div");
            notice.id = "duaNotice";

            Object.assign(notice.style, {
                position: "fixed",
                bottom: "20px",
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: "9999",
                padding: "12px 20px",
                borderRadius: "10px",
                background: "#075b35",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: "700",
                textAlign: "center",
                maxWidth: "90%",
                boxShadow: "0 5px 20px rgba(0,0,0,0.2)"
            });

            document.body.appendChild(notice);
        }

        notice.textContent = message;
        notice.style.display = "block";

        if (notice.hideTimer) {
            clearTimeout(notice.hideTimer);
        }

        notice.hideTimer = setTimeout(function () {
            notice.style.display = "none";
        }, 2500);
    }

    /* =====================================================
       EVENT LISTENERS
    ===================================================== */

    duaSearch.addEventListener("input", renderDuas);
    duaFilter.addEventListener("change", renderDuas);

    categoryButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            categoryButtons.forEach(function (item) {
                item.classList.remove("active");
            });

            button.classList.add("active");
            activeCategory = button.dataset.category || "all";
            renderDuas();
        });
    });

    duaGrid.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (!id) return;

        if (action === "favourite") toggleFavourite(id);
        if (action === "read") toggleRead(id);
        if (action === "copy") copyDua(id);
    });

    /* =====================================================
       INITIALISE
    ===================================================== */

    loadProgress();
    updateStats();
    renderDuas();

    console.log("NYW IBA Duas & Adhkar loaded successfully.");
    console.log("Original supplications: 35");
    console.log("New personal supplications: 200");
    console.log("Total supplications:", duas.length);
});
