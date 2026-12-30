const fs = require('node:fs/promises');
const syncFs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const execFileAsync = promisify(execFile);

const CONFIG = {
    municipality: 'Berlin',

    scriptMunicipalityGeo: path.resolve('./script/fetch-berlin-schools-geo.js'),
    scriptMunicipalityScrape: path.resolve('./script/fetch-berlin-schools-scrape.js'),
    scriptMunicipalityGrounds: path.resolve('./script/fetch-berlin-grounds.js'),
    scriptOSMGrounds: path.resolve('./script/fetch-osm-grounds.js'),
    scriptMunicipalityBuildings: path.resolve('./script/fetch-berlin-buildings.js'),
    scriptOSMBuildings: path.resolve('./script/fetch-osm-buildings.js'),
    scriptMunicipalityStreets: path.resolve('./script/fetch-berlin-streets.js'),
    scriptMunicipalitySpeedLimits: path.resolve('./script/fetch-berlin-speedlimits.js'),
    scriptOSMSpeedLimits: path.resolve('./script/fetch-osm-speedlimits.js'),
    scriptSchoolCards: path.resolve('./script/generate-schoolcards.js'),

    dataMunicipalitySchooolsGeo: path.resolve('./data/berlin/berlin-geo-schools.geojson'),
    dataMunicipalitySchooolsScrape: path.resolve('./data/berlin/berlin-school-register.geojson'),
    dataSchools: path.resolve('./data/berlin/berlin-schools.geojson'),
    dataMunicipalityGrounds: path.resolve('./data/berlin/berlin-alkis-grounds.geojson'),
    dataOSMGrounds: path.resolve('./data/berlin/berlin-osm-grounds.geojson'),
    dataGrounds: path.resolve('./data/berlin/berlin-grounds.geojson'),
    dataMunicipalityBuildings: path.resolve('./data/berlin/berlin-alkis-buildings.geojson'),
    dataOSMBuildings: path.resolve('./data/berlin/berlin-osm-buildings.geojson'),
    dataBuildings: path.resolve('./data/berlin/berlin-buildings.geojson'),
    dataMunicipalityStreets: path.resolve('./data/berlin/berlin-alkis-streets.geojson'),
    dataMunicipalitySpeedLimits: path.resolve('./data/berlin/berlin-alkis-speedlimits.geojson'),
    dataOSMSpeedLimits: path.resolve('./data/berlin/berlin-osm-speedlimits.geojson'),
    dataSpeedLimits: path.resolve('./data/berlin/berlin-speedlimits.geojson'),
    dataFinaleSchoolCards: path.resolve('./dist/data.json.gz'),
    dataFinaleSOSMchoolCards: path.resolve('./dist/data-osm.json.gz'),
};

async function runScript(scriptPath, outputFilePath) {
    if (syncFs.existsSync(outputFilePath)) {
        console.log(`Skipping script: ${scriptPath}`);
        return;
    }

    console.log(`Running script: ${scriptPath}`);

    const { stdout, stderr } = await execFileAsync(process.execPath, [scriptPath, CONFIG.municipality], {
        cwd: process.cwd(),
        env: process.env,
        stdout: 'pipe',
        stderr: 'pipe',
        stdio: 'pipe',
        process: 'inherit',
        maxBuffer: 10 * 1024 * 1024, // 10 MB
    });

    if (stdout && stdout.trim()) {
        console.log(stdout.trim());
    }
    if (stderr && stderr.trim()) {
        console.error(stderr.trim());
    }
}

async function readJsonFile(filePath) {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
}

function getCenter(feature) {
    if (feature.geometry && (feature.geometry.type === 'Point') && (Array.isArray(feature.geometry.coordinates))) {
        return [
            Number(feature.geometry.coordinates[0]),
            Number(feature.geometry.coordinates[1])
        ];
    }

    console.error(`Feature with ref ${feature.properties.ref} does not have a valid Point geometry.`);
    return null;
}

function findFeature(feature, featureList) {
    const featureCenter = getCenter(feature);
    const featureRef = feature.properties.ref;

    for (let f = 0; f < featureList.length; ++f) {
        const item = featureList[f];
        if (item.primary) {
            const itemCenter = getCenter(item.primary);
            const itemRef = item.primary.properties.ref;

            if (featureRef === itemRef) {
                return f;
            }
        }
    }

    return -1;
}

function isPrimarySchool(feature) {
    if (feature) {
        const type = String(feature.properties.type).toLowerCase();

        return type.includes('grundschule');
    }

    return false;
}

function mergeSchoolItem(primarySchool, additionalSchool) {
    const hitPrimary = isPrimarySchool(primarySchool);
    const hitAdditional = isPrimarySchool(additionalSchool);

    if (!hitPrimary && !hitAdditional) {
        return null;
    }

    if (primarySchool && additionalSchool) {
        primarySchool.properties.image = additionalSchool.properties.image || '';
        primarySchool.properties.additions = additionalSchool.properties.additions || '';

        if (hitAdditional && additionalSchool.properties.type) {
            primarySchool.properties.type = additionalSchool.properties.type;
        }

        return primarySchool;
    }

    if (additionalSchool) {
        if (hitAdditional) {
            console.warn(`Inconsistency detected: School ${additionalSchool.properties.ref} "${additionalSchool.properties.title}" is only available in additional source.`);
        }

        return null;
    }

    console.error('No valid school data available to merge.');
    return null;
}

function mergeSchoolItems(primarySchool, additionalSchools) {
    const hitPrimary = isPrimarySchool(primarySchool);

    if (additionalSchools.length === 0) {
        if (hitPrimary) {
            console.warn(`School: ${primarySchool.properties.title} is only available in primary source.`);
            return primarySchool;
        }
        return null;
    } else {
        let primaryAdditional = additionalSchools.find((additionalSchool) => isPrimarySchool(additionalSchool));
        primaryAdditional = primaryAdditional || additionalSchools[0];

        return mergeSchoolItem(primarySchool, primaryAdditional);
    }

    return null;
}

function mergeDatasets(primaryData, additionalData) {
    const primarySchools = primaryData.features;
    const additionalSchools = additionalData.features;

    const merged = [];

    for (const feature of primarySchools) {
        merged.push({
            primary: feature,
            additionals: [],
        });
    }

    for (const feature of additionalSchools) {
        const matchIdx = findFeature(feature, merged);
        if (matchIdx >= 0) {
            merged[matchIdx].additionals.push(feature);
        } else {
            merged.push({
                primary: null,
                additionals: [feature],
            });
        }
    }

    const schools = merged.map((item) => mergeSchoolItems(item.primary, item.additionals));

    return schools.filter((s) => s);
}

function mergeSpeedLimits(streetData, speedLimitData) {
    const streets = streetData.features;
    const speedLimits = speedLimitData.features;

    for (let feature of streets) {
        const limits = speedLimits.filter((feat) => feat.properties.id === feature.properties.id);

        if (limits.length > 0) {
            feature.properties.maxspeed = limits[0].properties.maxspeed;
            feature.properties.conditional = limits[0].properties.conditional;

            for (var l = 1; l < limits.length; ++l) {
                const limit = limits[l];

                if (feature.properties.maxspeed !== limit.properties.maxspeed) {
                    console.warn(`"${feature.properties.title}" with maxspeed of ${feature.properties.maxspeed} and ${limit.properties.maxspeed}`);
                    if (feature.properties.maxspeed < limit.properties.maxspeed) {
                        feature.properties.maxspeed = limit.properties.maxspeed;
                        feature.properties.conditional = limit.properties.conditional;
                    }
                } else if ((feature.properties.conditional === null) && (limit.properties.conditional !== null)) {
                    console.warn(`"${feature.properties.title}" with and without speed limit`);
                    feature.properties.conditional = limit.properties.conditional;
                } else if ((feature.properties.conditional !== null) && (limit.properties.conditional === null)) {
                    console.warn(`"${feature.properties.title}" with and without speed limit`);
                } else if ((JSON.stringify(feature.properties.conditional) !== JSON.stringify(limit.properties.conditional))) {
                    console.warn(`"${feature.properties.title}" with two different speed limits (${feature.properties.conditional.text} and ${limit.properties.conditional.text})`);
                }
            }
        }
    }

    return streets;
}

async function stitchSchools() {
    const [schoolGeoData, schoolScrapeData] = await Promise.all([
        readJsonFile(CONFIG.dataMunicipalitySchooolsGeo),
        readJsonFile(CONFIG.dataMunicipalitySchooolsScrape),
    ]);
    const schoolFeatures = mergeDatasets(schoolGeoData, schoolScrapeData);
    const schoolGeojson = {
        type: 'FeatureCollection',
        name: `${CONFIG.municipality}_Schools`,
        features: schoolFeatures
    };
    await fs.mkdir(path.dirname(CONFIG.dataSchools), { recursive: true });
    await fs.writeFile(CONFIG.dataSchools, JSON.stringify(schoolGeojson, null, 2), 'utf8');
    console.log(`Done: ${schoolGeojson.features.length} school objects saved in '${CONFIG.dataSchools}'.`);
}

async function stitchSpeedLimits() {
    const [streets, speedLimits] = await Promise.all([
        readJsonFile(CONFIG.dataMunicipalityStreets),
        readJsonFile(CONFIG.dataMunicipalitySpeedLimits),
    ]);
    const speedLimitFeatures = mergeSpeedLimits(streets, speedLimits);
    const speedLimitsGeojson = {
        type: 'FeatureCollection',
        name: `${CONFIG.municipality}_SpeedLimits`,
        features: speedLimitFeatures
    };
    await fs.mkdir(path.dirname(CONFIG.dataSpeedLimits), { recursive: true });
    await fs.writeFile(CONFIG.dataSpeedLimits, JSON.stringify(speedLimitsGeojson, null, 2), 'utf8');
    console.log(`Done: ${speedLimitsGeojson.features.length} street objects saved in '${CONFIG.dataSpeedLimits}'.`);
}

async function copyFile(sourcePath, targetPath) {
    try {
        await fs.copyFile(sourcePath, targetPath);
        console.log(`Done: copied '${path.basename(sourcePath)}' to '${path.basename(targetPath)}'.`);
    } catch (err) {
        console.error('Error copying file:', err.message);
    }
}

async function main() {
    console.log('');

    await runScript(CONFIG.scriptMunicipalityGeo, CONFIG.dataMunicipalitySchooolsGeo);
    await runScript(CONFIG.scriptMunicipalityScrape, CONFIG.dataMunicipalitySchooolsScrape);
    await runScript(CONFIG.scriptMunicipalityGrounds, CONFIG.dataMunicipalityGrounds);
    await runScript(CONFIG.scriptOSMGrounds, CONFIG.dataOSMGrounds);
    await runScript(CONFIG.scriptMunicipalityBuildings, CONFIG.dataMunicipalityBuildings);
    await runScript(CONFIG.scriptOSMBuildings, CONFIG.dataOSMBuildings);
    await runScript(CONFIG.scriptMunicipalityStreets, CONFIG.dataMunicipalityStreets);
    await runScript(CONFIG.scriptMunicipalitySpeedLimits, CONFIG.dataMunicipalitySpeedLimits);
    await runScript(CONFIG.scriptOSMSpeedLimits, CONFIG.dataOSMSpeedLimits);

    // first round only with osm data
    await stitchSchools();
    await copyFile(CONFIG.dataOSMGrounds, CONFIG.dataGrounds);
    await copyFile(CONFIG.dataOSMBuildings, CONFIG.dataBuildings);
    await copyFile(CONFIG.dataOSMSpeedLimits, CONFIG.dataSpeedLimits);
    await runScript(CONFIG.scriptSchoolCards, '');
    await copyFile(CONFIG.dataFinaleSchoolCards, CONFIG.dataFinaleSOSMchoolCards);

    // second round with municipality data
    await copyFile(CONFIG.dataMunicipalityGrounds, CONFIG.dataGrounds);
    await copyFile(CONFIG.dataMunicipalityBuildings, CONFIG.dataBuildings);
    await stitchSpeedLimits();
    await runScript(CONFIG.scriptSchoolCards, '');
}

main().catch((err) => {
    console.error('Fetch failed:', err.message);
    process.exitCode = 1;
});