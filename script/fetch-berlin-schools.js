const fs = require('node:fs/promises');
const path = require('node:path');

const WFS_CONFIG = {
    URL: 'https://gdi.berlin.de/services/wfs/schulen',
    feature: 'schulen:schulen',

    timeout: 30000,
};

const OUTPUT_DIR = path.resolve('./data/berlin');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'berlin-geo-schools.geojson');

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

function getPoint(geometry) {
    if (geometry?.type === 'Point' && Array.isArray(geometry.coordinates)) {
        return geometry.coordinates;
    }

    return null;
}

function isPrimarySchool(properties) {
    const kind = String(properties.schulart).toLowerCase();
    const type = String(properties.schultyp).toLowerCase();

    return kind.includes('grundschule') || type.includes('grundschule');
}

async function buildBerlinWfsDataset() {
    const data = await downloadWFSData(WFS_CONFIG.URL, WFS_CONFIG.feature);
    const schoolFeatures = Array.isArray(data?.features) ? data.features : [];

    const features = [];
    for (let f = 0; f < schoolFeatures.length; ++f) {
        const feat = schoolFeatures[f];
        const properties = feat?.properties ?? {};

        if (!isPrimarySchool(properties)) {
            continue;
        }

        const geometry = feat?.geometry ?? null;
        const location = getPoint(geometry);
        if (!location) {
            console.error(`Skipping school ${f + 1} of ${schoolFeatures.length}: No valid point geometry found.`);
            continue;
        }

        const props = {
            title: properties.schulname,
            ref: properties.bsn,
            type: properties.schulart,
            street: `${properties.strasse} ${properties.hausnr}`.trim(),
            zip: properties.plz,
            city: 'Berlin',
            district: properties.bezirk, // properties.ortsteil
            center: location,
            image: '', // not provided in WFS data
            additions: '', // not provided in WFS data
        };

        features.push({
            type: 'Feature',
            properties: props,
            geometry: {
                type: 'Point',
                coordinates: location
            }
        });
    }

    const geojson = {
        type: 'FeatureCollection',
        name: 'Berlin_Schools',
        features: features
    };

    return geojson;
}

async function main() {
    await fs.mkdir(OUTPUT_DIR, { recursive: true });
    const dataset = await buildBerlinWfsDataset();
    await fs.writeFile(OUTPUT_FILE, JSON.stringify(dataset, null, 2), 'utf8');

    console.log(`Done: ${dataset.features.length} school objects saved in '${OUTPUT_FILE}'.`);
}

main().catch((err) => {
    console.error('Fetch failed:', err.message);
    process.exitCode = 1;
});