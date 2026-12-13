-- Migration: Fix depart and deprotat tables to match entities

-- ============================================================
-- DEPART TABLE
-- ============================================================

-- 1. Drop PK constraint
ALTER TABLE depart DROP CONSTRAINT "PK_3654e1a8fdceced2b60b576d2cb";

-- 2. Rename columns
ALTER TABLE depart RENAME COLUMN id_apex TO id;
ALTER TABLE depart RENAME COLUMN obs_ind TO obsind;
ALTER TABLE depart RENAME COLUMN vld_roul TO vldroul;
ALTER TABLE depart RENAME COLUMN motif_a TO motifa;
ALTER TABLE depart RENAME COLUMN nbre_voy TO nbrevoy;
ALTER TABLE depart RENAME COLUMN date_sync TO "dateSync";

-- 3. Change types
ALTER TABLE depart ALTER COLUMN id TYPE varchar(20) USING id::varchar;
ALTER TABLE depart ALTER COLUMN cdmac TYPE integer USING cdmac::integer;
ALTER TABLE depart ALTER COLUMN deheups TYPE varchar(5) USING to_char(deheups, 'HH24:MI');
ALTER TABLE depart ALTER COLUMN deheufs TYPE varchar(5) USING to_char(deheufs, 'HH24:MI');
ALTER TABLE depart ALTER COLUMN deheuaa TYPE varchar(5) USING to_char(deheuaa, 'HH24:MI');
ALTER TABLE depart ALTER COLUMN deheudr TYPE varchar(5) USING to_char(deheudr, 'HH24:MI');
ALTER TABLE depart ALTER COLUMN deheupd TYPE varchar(5) USING to_char(deheupd, 'HH24:MI');
ALTER TABLE depart ALTER COLUMN cd1 TYPE integer USING cd1::integer;
ALTER TABLE depart ALTER COLUMN cd2 TYPE integer USING cd2::integer;
ALTER TABLE depart ALTER COLUMN cd3 TYPE integer USING cd3::integer;
ALTER TABLE depart ALTER COLUMN decmotifcha TYPE integer USING decmotifcha::integer;
ALTER TABLE depart ALTER COLUMN decmotifrea TYPE integer USING decmotifrea::integer;

-- 4. Recreate PK
ALTER TABLE depart ADD PRIMARY KEY (id);

-- ============================================================
-- DEPROTAT TABLE
-- ============================================================

-- 1. Drop PK constraint
ALTER TABLE deprotat DROP CONSTRAINT "PK_e92e2310d157e2a85f826bf5366";

-- 2. Rename columns
ALTER TABLE deprotat RENAME COLUMN id_apex_v TO id;
ALTER TABLE deprotat RENAME COLUMN id_apex TO idapex;
ALTER TABLE deprotat RENAME COLUMN lig_deccent TO ligdeccent;
ALTER TABLE deprotat RENAME COLUMN lig_decagenc TO ligdecagenc;
ALTER TABLE deprotat RENAME COLUMN h_depart_e TO hdeparte;
ALTER TABLE deprotat RENAME COLUMN h_retour_e TO hretoure;
ALTER TABLE deprotat RENAME COLUMN h_arrall_e TO harralle;
ALTER TABLE deprotat RENAME COLUMN h_arrret_e TO harrrete;
ALTER TABLE deprotat RENAME COLUMN r_annul TO rannul;
ALTER TABLE deprotat RENAME COLUMN motif_a TO motifa;
ALTER TABLE deprotat RENAME COLUMN recettes_voy TO recettesvoy;
ALTER TABLE deprotat RENAME COLUMN nbre_voy TO nbrevoy;
ALTER TABLE deprotat RENAME COLUMN plus_moins TO plusmoins;

-- 3. Change types
ALTER TABLE deprotat ALTER COLUMN dedated TYPE varchar(10) USING to_char(dedated, 'DD/MM/YYYY');
ALTER TABLE deprotat ALTER COLUMN hdeparte TYPE varchar(5) USING to_char(hdeparte, 'HH24:MI');
ALTER TABLE deprotat ALTER COLUMN hretoure TYPE varchar(5) USING to_char(hretoure, 'HH24:MI');
ALTER TABLE deprotat ALTER COLUMN harralle TYPE varchar(5) USING to_char(harralle, 'HH24:MI');
ALTER TABLE deprotat ALTER COLUMN harrrete TYPE varchar(5) USING to_char(harrrete, 'HH24:MI');
ALTER TABLE deprotat ALTER COLUMN cd2 TYPE integer USING cd2::integer;
ALTER TABLE deprotat ALTER COLUMN cd3 TYPE integer USING cd3::integer;
ALTER TABLE deprotat ALTER COLUMN decmotifcha TYPE integer USING decmotifcha::integer;
ALTER TABLE deprotat ALTER COLUMN decmotifrea TYPE integer USING decmotifrea::integer;

-- 4. Recreate PK
ALTER TABLE deprotat ADD PRIMARY KEY (id);
