const fs = require('node:fs/promises');
const path = require('node:path');
const readline = require('readline');

const WFS_CONFIG = {
    URL: 'https://gdi.berlin.de/services/wfs/tempolimits',
    feature: 'tempolimits:hoechstgeschwindigkeit',

    timeout: 30000,
};

const OUTPUT_DIR = path.resolve('./data/berlin');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'berlin-alkis-speedlimits.geojson');
const LIMIT_RANGE_ALL = 'ALL';             // 06:00 - 18:00
const LIMIT_RANGE_MORNING = 'MORNING';     // 06:00 - 08:00
const LIMIT_RANGE_AFTERNOON = 'AFTERNOON'; // 13:30 - 18:00
const LIMIT_RANGE_PARTLY = 'PARTLY';       // 08:00 - 16:00
const LIMIT_RANGE_POOR = 'POOR';           // >06:00 - <18:00

function parseConditionalSpeed(properties) {
    if (['Zeitangabe'].includes(properties.dann_t) || ['Lärmschutz','Schulwegsicherung','Schulwegsicherung, Kita','Schulwegsicherung, Kinder','Kita','unbekannt'].includes(properties.durch_t)) {
        if ((properties.zeit_t === null) && (properties.tag_t === null)) {
            return null;
        }

        if (properties.tag_t === null) {
            // mo - su
        } else if (properties.tag_t === 'Montag bis Freitag') {
            // mo - fr
        }

        const times = properties.zeit_t.split('-');
        const startHour = parseInt(times[0].split(':')[0], 10);
        const startMinute = parseInt(times[0].split(':')[1], 10);
        const endHour = parseInt(times[1].split(':')[0], 10);
        const endMinute = parseInt(times[1].split(':')[1], 10);
        const start = startHour + startMinute / 60;
        const end = endHour + endMinute / 60;
        const isoTime = ('0' + startHour).slice(-2) + ':' + ('0' + startMinute).slice(-2) + '-' + ('0' + endHour).slice(-2) + ':' + ('0' + endMinute).slice(-2)

        if ((18 <= start) && (start < 24) && (6 <= end)) {
            // ignore the night
            return false;
        }

        if ((start <= 6) && (18 <= end)) {
            return {
                range: LIMIT_RANGE_ALL,
                speed: properties.wert_ves,
                text: isoTime
            };
        }
        if ((start <= 6) && (8 <= end)) {
            return {
                range: LIMIT_RANGE_MORNING,
                speed: properties.wert_ves,
                text: isoTime
            };
        }
        if ((start <= 13.5) && (18 <= end)) {
            return {
                range: LIMIT_RANGE_AFTERNOON,
                speed: properties.wert_ves,
                text: isoTime
            };
        }
        if ((start <= 8) && (16 <= end)) {
            return {
                range: LIMIT_RANGE_PARTLY,
                speed: properties.wert_ves,
                text: isoTime
            };
        }
        if ((6 <= start) && (end <= 18)) {
            return {
                range: LIMIT_RANGE_POOR,
                speed: properties.wert_ves,
                text: isoTime
            };
        }
    } else if ('angeordnete Verkehrseinschränkung' === properties.durch_t) {
        // should be ok
    } else if ('Verkehrssicherheit' === properties.durch_t) {
        if ('bei Nässe' === properties.dann_t) {
            // ignore the weather
            return false;
        }
    }

    return null;
}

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
        const conditional = parseConditionalSpeed(feature.properties);

        if (conditional !== false) {
            feature.properties = {
                id: feature.properties.elem_nr,
                title: feature.properties.durch_t,
                maxspeed: feature.properties.wert_ves,
                conditional,
                type: 'road'
            };
        }
    });
    console.log('');

    return {
        type: 'FeatureCollection',
        name: 'ALKIS_SpeedLimits',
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