const fs = require('node:fs/promises');
const path = require('node:path');
const readline = require('readline');

const WFS_CONFIG = {
    URL: 'https://gdi.berlin.de/services/wfs/detailnetz',
    feature: 'detailnetz:c_strassenabschnitte',

    timeout: 30000,
};

const OUTPUT_DIR = path.resolve('./data/berlin');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'berlin-alkis-streets.geojson');

async function downloadWFSData(baseUrl, typeName) {
    console.log(`Download ${typeName} data...`);

    const srsName = 'EPSG:4326';
    const outputFormat = 'application/json';
    const bodyParams = new URLSearchParams({
        service: 'WFS',
        version: '2.0.0',
        request: 'GetFeature',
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

    data.features.forEach((feature, index) => {
//        process.stdout.clearLine();
//        process.stdout.cursorTo(0);
        readline.clearLine(process.stdout, 0);
        readline.cursorTo(process.stdout, 0);
        process.stdout.write(`Process street ${index + 1} of ${data.features.length}`);
        const bbox = feature.bbox;
        feature.properties = {
            id: feature.properties.dnez__sdatenid,
            title: feature.properties.strassenname,
            maxspeed: 50,
            conditional: '',
            type: 'road'
        };
    });
    console.log('');

    return {
        type: 'FeatureCollection',
        name: 'ALKIS_Streets',
        features: data.features
    };
}

async function main() {
    await fs.mkdir(OUTPUT_DIR, { recursive: true });
    const dataset = await buildAlkisWfsDataset();

    await fs.mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
    await fs.writeFile(OUTPUT_FILE, JSON.stringify(dataset, null, 2), 'utf8');

    console.log(`Done: ${dataset.features.length} streets saved in '${OUTPUT_FILE}'.`);
}

main().catch((error) => {
    console.error('Fetch failed:', error.message);
    console.error(error);
});