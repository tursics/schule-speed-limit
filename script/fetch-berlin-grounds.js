const fs = require('node:fs/promises');
const path = require('node:path');

const WFS_CONFIG = {
    URL: 'https://gdi.berlin.de/services/wfs/landesgrundvermoegen',
    feature: 'landesgrundvermoegen:e_fme_bezirk',

    timeout: 30000,
};

const OUTPUT_DIR = path.resolve('./data/berlin');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'berlin-alkis-grounds.geojson');

async function downloadWFSData(baseUrl, typeName) {
    // vermoegensstelle:
    //   Allgemeinbildende Schulen, Behinderteneinrichtungen, Bezirksamt,
    //   Bibliotheken, 'Bildung, Schule, Kultur', 'Einrichtungen d. soz. 
    //   Wohnhilfe', Finanzen, Friedhöfe, Gartenbau/Grünflächen, 
    //   Gärtnereien/Baumschulen, Gesundheit, Gewässer, 'Heime für Kinder und 
    //   Jugendliche', Jugend, Jugendpflegestätten, Jugendwohnheime, Kita, 
    //   Kita-Eigenbetriebe, Krematorien, 'Kunst- und Kulturamt', Musikschulen,
    //   Personal und Verwaltung, Schullandheime, Seniorenfreizeitstätten, 
    //   Seniorenheime, Seniorenwohnhäuser, Sonderschulen, Soziales, Sport,
    //   Stiftungen, Tiefbau, Volkshochschulen, Wirtschaft
    console.log(`Download ${typeName} data...`);

    const srsName = 'EPSG:4326';
    const outputFormat = 'application/json';
    const bodyParams = new URLSearchParams({
        service: 'WFS',
        version: '2.0.0',
        request: 'GetFeature',
//        CQL_FILTER: `(vermoegensstelle == 'Allgemeinbildende Schulen') OR (vermoegensstelle == 'Sonderschulen') OR (vermoegensstelle == 'Sport')`,
        CQL_FILTER: `(vermoegensstelle == 'Allgemeinbildende Schulen') OR (vermoegensstelle == 'Sonderschulen')`,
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
        const bbox = feature.bbox;
        feature.properties = {
            title: feature.properties.vermoegensstelle,
            ref: feature.properties.bezadf,
            id: feature.properties.uuid,
            street: '',
            zip: '',
            city: '',
            district: feature.properties.bezirk,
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

    console.log(`Done: ${dataset.features.length} school grounds saved in '${OUTPUT_FILE}'.`);
}

main().catch((error) => {
    console.error('Fetch failed:', error.message);
    console.error(error);
});