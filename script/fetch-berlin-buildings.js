const fs = require('node:fs/promises');
const path = require('node:path');

const WFS_CONFIG = {
    URL: 'https://gdi.berlin.de/services/wfs/alkis_gebaeude',
    feature: 'alkis_gebaeude:gebaeude',

    timeout: 30000,
};

const OUTPUT_DIR = path.resolve('./data/berlin');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'berlin-alkis-buildings.geojson');

async function downloadWFSData(baseUrl, typeName) {
    // https://bravors.brandenburg.de/sixcms/media.php/66/03-191202-Anlage%202%20-%20ALKIS-OK.pdf
    // page 135++
    // gfk 3020 -  Gebäude für Bildung und Forschung
    // gfk 3021 -  Allgemein bildende Schule
    // gfk 3022 -  Berufsbildende Schule
    // gfk 3023 -  Hochschulgebäude (Fachhochschule, Universität)
    // gfk 3024 -  Forschungsinstitut
    // gfk 3210 -  Gebäude für Sportzwecke
    // gfk 3211 -  Sport-, Turnhalle
    // gfk 3212 -  Gebäude zum Sportplatz

    console.log(`Download ${typeName} data...`);

    const srsName = 'EPSG:4326';
    const outputFormat = 'application/json';
    const bodyParams = new URLSearchParams({
        service: 'WFS',
        version: '2.0.0',
        request: 'GetFeature',
        CQL_FILTER: `(gfk == 3021) OR (gfk == 3210) OR (gfk == 3211) OR (gfk == 3212)`,
        typeNames: typeName,
        srsName,
        outputFormat,
    });

    try {
        const response = await fetch(`${baseUrl}?${bodyParams.toString()}`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json, geo+json',
                'User-Agent': 'SchoolSpeedLimitBot/1.0 (thomas@tursics.de)'
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status} ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Fetch failed:', error.message);
        console.error(error);
        return null;
    }
}

async function buildAlkisWfsDataset() {
    const data = await downloadWFSData(WFS_CONFIG.URL, WFS_CONFIG.feature);

    // https://fbinter.stadt-berlin.de/fb_daten/beschreibung/datenformatbeschreibung/datenformatbeschreibung_alkis_berlin.pdf
    // gfk Gebäudefunktion (Schlüssel)
    // bezgfk Gebäudefunktion (Bezeichnung)
    // aog Anzahl der Obergeschosse
    // nam Name

    data.features.forEach((feature, index) => {
        const bbox = feature.bbox;
        feature.properties = {
            title: feature.properties.nam,
            ref: feature.properties.gfk,
            id: feature.properties.uuid,
            street: feature.properties.namlag,
            zip: '',
            city: '',
            district: '',
            levels: feature.properties.aog,
            center: [
                Math.round((bbox[0] + (bbox[2] - bbox[0]) / 2) * 1000000) / 1000000,
                Math.round((bbox[1] + (bbox[3] - bbox[1]) / 2) * 1000000) / 1000000],
        };
    });

    return {
        type: 'FeatureCollection',
        name: 'ALKIS_Buildings',
        features: data.features
    };
}

async function main() {
    await fs.mkdir(OUTPUT_DIR, { recursive: true });
    const dataset = await buildAlkisWfsDataset();

    await fs.mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
    await fs.writeFile(OUTPUT_FILE, JSON.stringify(dataset, null, 2), 'utf8');

    console.log(`Done: ${dataset.features.length} school objects saved in '${OUTPUT_FILE}'.`);
}

main().catch((error) => {
    console.error('Fetch failed:', error.message);
    console.error(error);
});