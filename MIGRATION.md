# Guida alla migrazione: `cineMatch` (privata) → `CineDuo` (pubblica)

Questa guida spiega come trasferire in sicurezza **Watchlist, visti, voti e note personali** dall'app privata (`cineMatch`) alla nuova app pubblica multi-stanza (`CineDuo`), senza perdere nulla.

---

## Perché servono due import separati?

In `CineDuo` ogni utente ha una propria identità reale (`user_id` anonimo di Supabase) protetta da **Row Level Security (RLS)**:

- **Archivio personale (`user_movies`):** ciascun utente può scrivere **solo** sul proprio `user_id`. I dati di Claudio e i dati di Eusebia restano sempre portabili e separati (anche in caso di più stanze, es. *Compagna* + *Figlia*).
- **Dati di stanza (`room_items`):** Watchlist, titoli e note condivise appartengono alla singola stanza.
- **Nome visualizzato (`display_name`):** è solo un'etichetta. Quando Eusebia accetta l'invito può scrivere il nome che preferisce (`Eusebia`, `Bia`, ecc.) senza influire sui dati importati.

> [!NOTE]
> Quando **tu** importi il **`Backup stanza`**, vengono caricati:
> - tutti i titoli e la Watchlist nella stanza (`room_items`),
> - i **tuoi** visti, voti e note personali (`legacy_user_id === 'claudio'`).
>
> I dati personali di Eusebia (`legacy_user_id === 'eusebia'`) **non vengono importati sul tuo account** per sicurezza: li caricherà direttamente lei sul proprio `user_id` tramite il suo file personale.

---

## Procedura passo-passo

### Fase 1 — Esportazione da `cineMatch` (app privata)

1. Apri **`cineMatch`** (`https://cinematch-woad-ten.vercel.app/`).
2. Con il profilo **Claudio**, apri **Impostazioni → Backup**:
   - Clicca **`Backup stanza`** → salva il file `cineduo-stanza-YYYY-MM-DD.json`.
3. Passa temporaneamente al profilo **Eusebia** (*Impostazioni → Cambia profilo*), poi apri **Impostazioni → Backup**:
   - Clicca **`I miei dati (Eusebia)`** → salva il file `cineduo-personale-eusebia-YYYY-MM-DD.json`.
   - Invia questo file a Eusebia (es. via WhatsApp).
4. Torna sul tuo profilo **Claudio** in `cineMatch`.

*(Non cancellare nulla su `cineMatch`: puoi continuare a tenerla come backup finché non verifichi che tutto sia perfetto sulla pubblica!)*

---

### Fase 2 — Importazione su `CineDuo` (app pubblica) — **Claudio**

1. Apri **`CineDuo`** (`https://cineduo-sigma.vercel.app/`).
2. Crea la vostra stanza (es. **`Claudio & Eusebia`**) con il tuo nome.
3. Apri **Impostazioni → Backup & Portability (v2) → `Import JSON`**.
4. Seleziona il file **`cineduo-stanza-YYYY-MM-DD.json`**.
5. Attendi il toast di conferma (`Imported N titles from JSON v2!`).
6. Copia il **link invito** (`https://cineduo-sigma.vercel.app/join/XXXXXX`) e mandalo a Eusebia.

---

### Fase 3 — Ingresso e importazione personale — **Eusebia**

1. Apri il **link invito** ricevuto da Claudio.
2. Inserisci il nome che preferisci (es. `Eusebia` o `Bia`) e clicca **`Entra nella stanza`**.
3. Apri **Impostazioni → Backup & Portability (v2) → `Import JSON`**.
4. Seleziona il file **`cineduo-personale-eusebia-YYYY-MM-DD.json`** ricevuto da Claudio.
5. Attendi il toast di conferma.

---

## Verifica finale

Su entrambi i dispositivi dovreste vedere istantaneamente:
- Gli stessi titoli in **Programma** (Watchlist condivisa).
- In **Diario**:
  - 🟢 **Visto da entrambi** sui titoli segnati da tutti e due.
  - 🔵 **Solo Claudio** sui titoli visti solo da te.
  - 🟠 **Solo Eusebia** sui titoli visti solo da lei.
- Voti a stelline e **note personali** di ciascuno separati dalle **note di stanza**.

---

## Gestione stanze multiple (opzionale)

Una volta completata la migrazione, se vuoi usare `CineDuo` anche con un'altra persona (es. tua figlia):
1. Clicca sul nome stanza **`▾`** in alto a sinistra → **`Create new room`**.
2. I tuoi **visti, voti e note personali** ti seguiranno automaticamente nella nuova stanza.
3. Watchlist, Match e note di stanza resteranno invece completamente separati per ciascuna stanza.
