---
permalink: index
tipus: áttekintés
---

# 🧭 SPSS elemzési útmutató – Kezdőlap

Van egy kérdőíved, és statisztikát kell írnod belőle a dolgozatodba? Jelöld be, mire van szükséged, és megkapod, mit olvass el, milyen sorrendben.

[[Útvonaltervező|🧭 Összeállítom az útvonalamat]]

Csak azt szeretnéd tudni, melyik elemzés kell? [[#🌳 Melyik elemzést válasszam?|Nézd meg a döntési fát]].

> [!tip]- 🚀 A legrövidebb út szakdolgozathoz, útvonaltervező nélkül
> Ha nem szeretnél útvonalat összeállítani, szakdolgozathoz általában ezt érdemes végigolvasnod:
> **1.2 vagy 1.3** (export) → **2.1–2.5** (átkódolás Excelben) → **3.1–3.3** (SPSS-be töltés) → **5.1–5.2** (a minta bemutatása) → **6.0**, majd a te próbád (6.1–6.4) → **7.1–7.3** (megírás).
> A 4. fejezet fogalmaihoz akkor lapozz vissza, amikor egy jegyzet hivatkozik rájuk.
> Ha a kurzusod mást kér (például csak kereszttáblát, vagy Excelben készíted a leíró statisztikát), az [[Útvonaltervező]] összeállítja a neked szóló jegyzetlistát.

---

## 📚 Fejezetek
1. [[01 Adatexport|Adatexport]]: A kérdőív összeállításától az Excel-exportig.
2. [[02 Átkódolás Excelben|Átkódolás Excelben]]: A szöveges válaszok számkódokká alakítása Excelben, a kódkönyv alapján.
3. [[03 SPSS-be töltés|SPSS-be töltés]]: Az adatok betöltése SPSS-be és a változók beállítása.
4. [[04 Alapfogalmak|Alapfogalmak]]: Az elemzésekhez szükséges fogalmak.
5. [[05 Leíró statisztika|Leíró statisztika]]: A minta és a válaszok bemutatása.
6. [[06 Elemzések|Hipotézisvizsgálat]]: A hipotézisvizsgálat próbái. Kezdd a 6.0 jegyzettel!
7. [[07 Eredmények közlése|Eredmények közlése]]: Az eredmények leírása a dolgozatban.

## 🌳 Melyik elemzést válasszam?

Először döntsd el, mi a **függő változód** (amit magyarázni szeretnél), és mi a **független változód** (ami alapján csoportosítasz). Ha a konzulensed vagy a folyóirat előír valamit, az az irányadó → *6.0 Paraméteres vagy nemparaméteres próba*.

```mermaid
flowchart TD
    A{Milyen a függő változó?} -->|"Kategoriális<br>pl. nem, szak,<br>igen / nem válasz"| B[Kereszttábla +<br>khi-négyzet próba]
    A -->|"Likert-tétel (egyetértés, 1–5),<br>gyakorisági skála<br>(soha – mindig), index<br>vagy valódi szám (életkor)"| C{Hány csoportot<br>hasonlítasz össze?}
    A -->|"Sorrendi kategóriák<br>pl. végzettség,<br>jövedelemsáv, korcsoport"| H{Hány csoportot<br>hasonlítasz össze?}
    C -->|2 csoport| D[Welch-féle<br>t-próba]
    C -->|3 vagy több csoport| E[Welch-féle ANOVA +<br>Games–Howell]
    H -->|2 csoport| F[Mann–Whitney-próba]
    H -->|3 vagy több csoport| G[Kruskal–Wallis-próba]
    D -.->|Likert- és<br>gyakorisági tételnél| F2[Mann–Whitney<br>ellenőrzésként]
    E -.->|Likert- és<br>gyakorisági tételnél| G2[Kruskal–Wallis<br>ellenőrzésként]
```

**Nem tudod, melyik a te függő változód?** Keresd meg a hozzá hasonlót:

| Típus | Példák |
| :--- | :--- |
| **Kategoriális** (nincs sorrendje) | nem; szak; lakóhely típusa; igen / nem kérdés („Hallottál már az alapjövedelemről?”); feleletválasztós kérdés („Melyik közösségi oldalt használod a legtöbbet?”) |
| **Likert-tétel** | egyetértés egy állítással (1 = egyáltalán nem értek egyet … 5 = teljesen egyetértek); elégedettség (1–5); fontosság (1–5) |
| **Gyakorisági skála** | „Milyen gyakran követed a híreket?” (soha – ritkán – néha – gyakran – mindig) |
| **Index** | több, ugyanarról szóló Likert-tétel átlaga, pl. az alapjövedelemmel kapcsolatos attitűd |
| **Valódi szám** | életkor években; havi kiadás forintban; az elmúlt évben olvasott könyvek száma; heti munkaórák száma |
| **Sorrendi kategóriák** (van sorrendje, de az átlaga nem értelmezhető) | legmagasabb iskolai végzettség; jövedelemsáv; korcsoport; évfolyam |

**Példák kérdésekre és a hozzájuk tartozó elemzésre:**

| Kérdés | Függő változó | Független változó | Elemzés |
| :--- | :--- | :--- | :--- |
| Különbözik-e a nők és a férfiak között, mennyire értenek egyet egy állítással? | Likert-tétel (Ordinal) vagy index (Scale) | kategoriális, **2** csoport | Welch-féle t-próba (Likert-tételnél + Mann–Whitney ellenőrzés) |
| Különbözik-e a lakóhely típusa szerint, mennyire aggódnak a válaszadók a munkaerőpiaci kilátásaik miatt? | Likert-tétel (Ordinal) vagy index (Scale) | kategoriális, **3+** csoport | Welch-féle ANOVA (Likert-tételnél + Kruskal–Wallis ellenőrzés) |
| Különbözik-e, milyen gyakran követik a híreket azok, akik hallottak már az alapjövedelemről, és akik még nem? | gyakorisági skála (Ordinal) | kategoriális, **2** csoport | Welch-féle t-próba + Mann–Whitney ellenőrzés |
| Összefügg-e az alapjövedelem ismerete azzal, hogy ki tart az automatizáció miatti munkahelymegszűnésektől? | kategoriális | kategoriális | Kereszttábla |

---

## 🗺️ A teljes folyamat

```mermaid
flowchart TB
    subgraph S1["Adatok előkészítése (1–2.)"]
        direction LR
        A[Kérdőív<br>Google / MS Forms] --> B[Export<br>Excelbe] --> C[Kódkönyv<br>elkészítése] --> D[Átkódolás<br>Excelben]
    end
    subgraph S2["SPSS (3.)"]
        direction LR
        E[Importálás<br>SPSS-be] --> F[Variable View<br>beállítása]
    end
    subgraph S3["Elemzés és közlés (5–7.)"]
        direction LR
        G[Leíró<br>statisztika] --> H[Hipotézis-<br>vizsgálat] --> I[Eredmények<br>közlése]
    end
    S1 --> S2 --> S3
```

---

## 📎 További tudnivalók

> [!tip]- Hogyan használd?
> - A kék szavak **linkek**: kattints rájuk, és az adott jegyzethez jutsz.
> - Számítógépen, ha egy linkre viszed az egeret, előnézetben is megnézheted.
> - Minden elemzés-jegyzet ugyanazt a szerkezetet követi: *Mikor használd? → Előfeltételek → Hipotézisek → SPSS lépései → Az output olvasása → Hogyan írd le? → Gyakori hibák*.
> - A lenyitható **🔬 Mélyebben** dobozokban a módszertani háttér és a szakirodalmi vita van, forrásokkal. A szakdolgozathoz nem kell elolvasnod őket, de a TDK-hoz és a konzulensi egyeztetéshez hasznosak.

> [!example]- 📎 Gyakorló adatbázis
> Az útmutató példái egy valódi kérdőíves felmérésből származnak (*N* = 125), amely az alapjövedelemmel (alanyi jogon járó jövedelemmel) kapcsolatos attitűdöket vizsgálta. Minden példát magad is lefuttathatsz:
> - [[Alapjovedelem_gyakorlo_adatbazis.xlsx]]: a nyers export, a kódolt adatok és a kódkönyv (az 1–3. fejezethez). Kezdd az *Olvass el* lappal.
> - [[Alapjovedelem_gyakorlo_adatbazis.sav]]: ugyanez SPSS-ben, beállított címkékkel, mérési szintekkel és hiányzó értékekkel (a 4–7. fejezethez).
>
> > [!info]- Melyik változók szimuláltak?
> > Öt változó szimulált gyakorló változó: a három gyakorisági skála (`hirek_gyak`, `megtakarit_gyak`, `penzugy_besz`) és két számváltozó (`olvasott_konyv`, `havi_onkentes_ora`). A `kor_kat` az életkorból képzett korcsoport. A jövedelemkérdésnél 5 fő „Nem kívánok válaszolni” válasza és a `jovedelem`, illetve az `ismeret` megfordított kódolása szintén a gyakorlást szolgálja.

> [!info]- Az útmutató alapelvei
> - **Welch-próbák alapból:** két csoportnál a Welch-féle t-próbát, három vagy több csoportnál a Welch-féle ANOVA-t és a Games–Howell post hoc próbát használjuk. A klasszikus változatokat lenyitható dobozokban mutatjuk meg, ha a konzulensed ezt kéri.
> - **Likert-tételek:** a Variable View-ban **Ordinal**, az elemzésben Welch-próba, mellette az eloszlás bemutatása és nemparaméteres ellenőrzés → *4.5 Likert-adatok és normalitás*.
> - **Hatásmérték:** opcionális, külön jegyzetekben (alapszintű szakdolgozatban ritkán kérik); ha közlöd, csak azt, amit az SPSS kiír → *4.3 Hatásmérték (opcionális)*.
> - **Menük:** a képernyőképek és a menünevek angolul szerepelnek (az SPSS angol felülete), mellettük zárójelben a magyar fordítás. Az útmutató SPSS 27-tel készült.

> [!note] Később bővül
> A megbízhatóságvizsgálat (Cronbach-alfa), a skálaképzés, a korreláció, a CFA és a klaszterelemzés később kerül az útmutatóba.
