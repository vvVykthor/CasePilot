# Ghid de Integrare: Endpoints și Fluxul de Lucru CVR Engine API

Documentul prezintă arhitectura de integrare a sistemului CasePilot cu API-ul oficial **CVR Engine API (`https://api1.e-just.ro/v1`)** prin serverul proxy intermediar și fluxul complet de date de la încărcarea documentului până la descărcarea PDF-ului final.

---

## 🏗️ 1. Arhitectura Proxy și Securitate

Din motive de securitate a browser-ului (evitare reguli CORS și protejarea cheii secrete `CVR_API_KEY`), toate apelurile front-end sunt canalizate prin serverul local Node.js (`server.js` rulat pe portul `3000`).

```mermaid
sequenceDiagram
    participant FE as Front-End (main.js)
    participant Proxy as Server Local (server.js)
    participant CVR as CVR Engine API (api1.e-just.ro)

    FE->>Proxy: Apel local la `/api/cvr/*` (fără CORS)
    Note over Proxy: Citește cheia CVR_API_KEY din .env
    Proxy->>CVR: Redirecționează cu header-ul X-Api-Key
    CVR-->>Proxy: Returnează rezultatele oficiale (JSON/PDF)
    Proxy-->>FE: Transmite răspunsul brut înapoi la Client
```

---

## 📡 2. Detalii Endpoints (Proxy & API)

### 🏥 Endpoint de Verificare Stare (Health Check)
* **URL Local**: `GET http://localhost:3000/api/cvr/health`
* **URL CVR**: `GET https://api1.e-just.ro/v1/health`
* **Descriere**: Verifică dacă cheia API este validă și dacă serverul API este disponibil.
* **Format Răspuns**:
  ```json
  {
    "stare": "ok"
  }
  ```

---

### 🏛️ Endpoint pentru Instanțe și Competență Teritorială
* **URL Local**: `GET http://localhost:3000/api/cvr/instante?judet={JUDET}&localitate={LOCALITATE}`
* **URL CVR**: `GET https://api1.e-just.ro/v1/instante`
* **Descriere**: Identifică automat judecătoria competentă teritorial pe baza sediului/domiciliului pârâtului (ex. Timișoara, Județul Timiș).
* **Format Răspuns**:
  ```json
  {
    "judecatorie": "Judecatoria TIMISOARA",
    "judet_canonic": "TIMIS",
    "necesita_alegere_manuala": false,
    "optiuni": [
      {
        "nume": "Judecatoria TIMISOARA",
        "adresa": "Timisoara, P-ța Tepeș Vodă nr. 2A, Cod poștal 300055, Județul Timiș",
        "email": "jud-timisoara-reg@just.ro"
      }
    ]
  }
  ```

---

### 📂 Endpoint-uri de Extragere Inteligentă (AI OCR)
* **URL Local**: `POST http://localhost:3000/api/cvr/facturi/extragere` sau `/contracte/extragere`
* **Metodă**: `POST` (Multipart / Form-Data)
* **Parametri**: Fișierul PDF sau imaginea încărcată în câmpul `file`.
* **Descriere**: Extrage automat entitățile juridice (furnizor, client, CUI, adresă), numărul de factură, data scadenței și sumele.

---

### ⚖️ Endpoint Înregistrare și Verificare Criterii Admisibilitate
* **URL Local**: `POST http://localhost:3000/api/cvr/cazuri`
* **URL CVR**: `POST https://api1.e-just.ro/v1/cazuri`
* **Descriere**: Cel mai important endpoint. Rulează pipeline-ul legal determinist:
  1. Calculează taxa judiciară de timbru (OUG 80/2013).
  2. Calculează dobânzile acumulate la data depunerii.
  3. Verifică încadrarea în plafonul de maximum 50.000 lei (Art. 1025 CPC).
  4. Generază ghidul de depunere specific instanței respective.
* **Payload Request (Exemplu real)**:
  ```json
  {
    "reclamant": {
      "denumire": "BLIDARIU FLORELA AUDIT SI EXPERTIZA S.R.L.",
      "sediu": "Str. 1 Decembrie 1918, Nr. 53, Timisoara",
      "cui": "RO17129051",
      "nr_orc": "J35/111/2005",
      "cont_bancar": "RO72BTRLRONCRT0368658501"
    },
    "parat": {
      "denumire": "SOLAR SEED S.R.L.",
      "sediu": "Str. Brasov, Nr.6, Ap.4/1-2, Timisoara",
      "cui": "RO48305590"
    },
    "obiect": "Pretenții contravaloare servicii contabilitate",
    "factura_nr": "BLI 3263",
    "factura_data": "2026-01-01",
    "scadenta": "2026-01-06",
    "suma_principal": "643.00",
    "instanta": "Judecatoria TIMISOARA",
    "solicita_dobanda": true,
    "dobanda_de_la": "2026-01-06"
  }
  ```
* **Răspuns API**:
  ```json
  {
    "id": "8d251b33-d16f-4b4c-9973-4b877c7d9e17",
    "stare": "admisibil",
    "taxa_timbru": "50",
    "dobanda": "55.43",
    "document_url": "/v1/cazuri/8d251b33-d16f-4b4c-9973-4b877c7d9e17/document",
    "ghid_depunere": "Ghid detaliat de depunere ..."
  }
  ```

---

### 📄 Descărcare Formular PDF Completat
* **URL Local**: `GET http://localhost:3000/api/cvr/cazuri/{ID_CAZ}/document`
* **URL CVR**: `GET https://api1.e-just.ro/v1/cazuri/{ID_CAZ}/document`
* **Descriere**: Descarcă direct fișierul `.pdf` oficial, completat conform Ordinului Ministrului Justiției nr. 359/2013, gata semnat și pregătit pentru trimitere prin Dosarul Electronic Național (DEN) sau e-mail.

---

## 🔄 3. Ordinea Apelurilor în Aplicație (Lifecycle Flow)

Fluxul operațional parcurge 5 pași strict logici:

```mermaid
graph TD
    A[Pas 1: Upload Documente] -->|OCR Heuristic / API Extragere| B[Pas 2: Completare automata date client/parat/creanta]
    B -->|User confirmă sau editează| C[Pas 3: Apel /api/cvr/instante pentru competenta]
    C -->|Identificare judecătorie| D[Pas 4: Salvare caz prin /api/cvr/cazuri]
    D -->|Obținere calcul taxă de timbru și dobânzi| E[Pas 5: Descărcare PDF oficial via /cazuri/id/document]
```

1. **Pasul 1: Încărcarea documentelor**
   - Utilizatorul încarcă factura fiscală sau contractul.
   - Front-end-ul analizează brut textul și completează datele în UI.

2. **Pasul 2: Identificarea Instanței Teritoriale**
   - Front-end-ul trimite localitatea și județul pârâtului la `GET /instante`.
   - Se selectează Judecătoria competentă teritorial și se adaugă la formular.

3. **Pasul 3: Trimiterea cazului spre validare și stocare**
   - Utilizatorul apasă pe butonul de analiză sau generare.
   - Aplicația trimite datele la `POST /cazuri`.
   - Motorul returnează taxa de timbru calculată (ex: `50 RON`), dobânzile calculate automat (`55.43 RON`) și ID-ul cazului creat.

4. **Pasul 4: Actualizarea UI-ului cu datele oficiale**
   - Aplicația actualizează totalul general la `698.43 RON` (principal + dobânzi) și afișează taxa de timbru corectă.

5. **Pasul 5: Descărcarea PDF-ului oficial**
   - Când utilizatorul apasă butonul „Descarcă PDF”, browser-ul accesează endpoint-ul `/cazuri/{id}/document` prin proxy, descărcând documentul oficial prelucrat de sistemul judiciar.
