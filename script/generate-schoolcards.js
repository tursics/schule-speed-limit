const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const readline = require('readline');

const CONFIG = {
    dataSchools: path.resolve('./data/berlin/berlin-schools.geojson'),
    dataGrounds: path.resolve('./data/berlin/berlin-grounds.geojson'),
    dataBuildings: path.resolve('./data/berlin/berlin-buildings.geojson'),
    dataSpeedLimits: path.resolve('./data/berlin/berlin-osm-speedlimits.geojson'),

    finalSchoolCards: path.resolve('./data/berlin/berlin-school-cards.json'),
    compressedSchoolCards: path.resolve('./dist/data.json.gz'),

    // Berlin is approximately on latitude 52.52 degree north
    metersPerDegreeLon: 111320 * Math.cos(52.52 * Math.PI / 180),
    metersPerDegreeLat: 111320,

    canvasSize: 200,    // target SVG viewBox (200 x 200 pixels)
    viewSize: 200,      // radius is 100 meter

    outcodes: {
        inside: 0, // 0000
        bottom: 1, // 0001
        right: 2,  // 0010
        left: 4,   // 0100
        top: 8     // 1000
    },

    limitRanges: {
        all: 'ALL',             // 06:00 - 18:00
        morning: 'MORNING',     // 06:00 - 08:00
        afternoon: 'AFTERNOON', // 13:30 - 18:00
        partly: 'PARTLY',       // 08:00 - 16:00
        poor: 'POOR'            // >06:00 - <18:00
    },
};

function convertGeoToSVG(lon, lat, centerLon, centerLat) {
    const diffX = (lon - centerLon) * CONFIG.metersPerDegreeLon;
    const diffY = (lat - centerLat) * CONFIG.metersPerDegreeLat;

    const x = Math.round(((diffX + CONFIG.viewSize) / (CONFIG.viewSize * 2)) * CONFIG.canvasSize);
    const y = Math.round(((CONFIG.viewSize - diffY) / (CONFIG.viewSize * 2)) * CONFIG.canvasSize);

    return [x, y];
}

function isInsideCanvas([x, y]) {
    const ret =
        (x >= 0) &&
        (x <= CONFIG.canvasSize) &&
        (y >= 0) &&
        (y <= CONFIG.canvasSize);
    return ret;
}

function getOutCode(x, y, minX, minY, maxX, maxY) {
    let code = CONFIG.outcodes.inside;

    if (x < minX) {
        code |= CONFIG.outcodes.left;
    } else if (x > maxX) {
        code |= CONFIG.outcodes.right;
    }

    if (y < minY) {
        code |= CONFIG.outcodes.bottom;
    } else if (y > maxY) {
        code |= CONFIG.outcodes.top;
    }

    return code;
}

function bboxClip([x1, y1], [x2, y2], minX = 0, minY = 0, maxX = CONFIG.canvasSize, maxY = CONFIG.canvasSize) {
    let code1 = getOutCode(x1, y1, minX, minY, maxX, maxY);
    let code2 = getOutCode(x2, y2, minX, minY, maxX, maxY);
    let accept = false;

    while (true) {
        if ((code1 | code2) === CONFIG.outcodes.inside) {
            accept = true;
            break;
        } else if ((code1 & code2) !== CONFIG.outcodes.inside) {
            break;
        } else {
            let x, y;
            const outcodeOut = code1 !== CONFIG.outcodes.inside ? code1 : code2;

            if (outcodeOut & CONFIG.outcodes.top) {
                x = x1 + (x2 - x1) * (maxY - y1) / (y2 - y1);
                y = maxY;
            } else if (outcodeOut & CONFIG.outcodes.bottom) {
                x = x1 + (x2 - x1) * (minY - y1) / (y2 - y1);
                y = minY;
            } else if (outcodeOut & CONFIG.outcodes.right) {
                y = y1 + (y2 - y1) * (maxX - x1) / (x2 - x1);
                x = maxX;
            } else if (outcodeOut & CONFIG.outcodes.left) {
                y = y1 + (y2 - y1) * (minX - x1) / (x2 - x1);
                x = minX;
            }

            if (outcodeOut === code1) {
                x1 = x;
                y1 = y;
                code1 = getOutCode(x1, y1, minX, minY, maxX, maxY);
            } else {
                x2 = x;
                y2 = y;
                code2 = getOutCode(x2, y2, minX, minY, maxX, maxY);
            }
        }
    }

    return accept ? { x1, y1, x2, y2 } : null;
}

function streetGetLength(svgCoords) {
    let streetLength = 0;
    const coords = svgCoords.length;

    for (let i = 1; i < coords; ++i) {
        const point1 = svgCoords[i - 1];
        const point2 = svgCoords[i];
        const clipped = bboxClip(point1, point2);

        if (clipped) {
            const dx = clipped.x2 - clipped.x1;
            const dy = clipped.y2 - clipped.y1;
            streetLength += Math.sqrt(dx * dx + dy * dy);
        }
    }

    return Math.round(streetLength);
}

function streetIntersectsCanvas(coords) {
    for (let i = 0; i < coords.length; ++i) {
        if (isInsideCanvas(coords[i])) {
            return true;
        }

        if (i > 0) {
            const p1 = coords[i - 1];
            const p2 = coords[i];
            const minX = Math.min(p1[0], p2[0]);
            const maxX = Math.max(p1[0], p2[0]);
            const minY = Math.min(p1[1], p2[1]);
            const maxY = Math.max(p1[1], p2[1]);

            if (!(maxX < 0 || minX > CONFIG.canvasSize || maxY < 0 || minY > CONFIG.canvasSize)) {
                return true;
            }
        }
    }

    return false;
}

function getObjectCenter(item) {
    if (item.properties && Array.isArray(item.properties.center) && item.properties.center.length === 2) {
        return item.properties.center;
    }

    if (item.geometry.type === 'Point') {
        return item.geometry.coordinates;
    }

    if ((item.geometry.type === 'Polygon') && item.geometry.coordinates[0]) {
        const points = item.geometry.coordinates[0];
        const lon = points.reduce((sum, point) => sum + point[0], 0) / points.length;
        const lat = points.reduce((sum, point) => sum + point[1], 0) / points.length;
        return [lon, lat];
    }

    return [13.409779, 52.520645];
}

/*function pointToCircle([x, y], radius = 40) {
    const sides = 16;
    const points = [];

    for (let i = 0; i < sides; ++i) {
        const angle = (i * 2 * Math.PI) / sides;
        const pointX = Math.round(x + radius * Math.cos(angle));
        const pointY = Math.round(y + radius * Math.sin(angle));
        points.push([pointX, pointY]);
    }

    return points;
}*/

function isValidSchool([x, y]) {
    return (x !== 13.409779) && (y !== 52.520645);
}

function processData() {
    console.log('Convert school data...');

    if (!fs.existsSync(CONFIG.dataSchools) || !fs.existsSync(CONFIG.dataSpeedLimits) || !fs.existsSync(CONFIG.dataBuildings) || !fs.existsSync(CONFIG.dataGrounds)) {
        console.error('Files missing: Please run all fetch scripts first!');
        return;
    }

    const schools = JSON.parse(fs.readFileSync(CONFIG.dataSchools, 'utf8')).features;
    const streets = JSON.parse(fs.readFileSync(CONFIG.dataSpeedLimits, 'utf8')).features;
    const buildings = JSON.parse(fs.readFileSync(CONFIG.dataBuildings, 'utf8')).features;
    const grounds = JSON.parse(fs.readFileSync(CONFIG.dataGrounds, 'utf8')).features;

    const cards = [];

    schools.forEach((school, index) => {
//        process.stdout.clearLine();
//        process.stdout.cursorTo(0);
        readline.clearLine(process.stdout, 0);
        readline.cursorTo(process.stdout, 0);
        process.stdout.write(`Process school ${index + 1} of ${schools.length}`);

        const id = school.properties.ref || `school_${index + 1}`;
        const title = school.properties.title || 'Unknown School';
        const type = school.properties.type || '';
        const addressStreet = school.properties.street || '';
        const addressZIP = school.properties.zip || '';
        const addressCity = school.properties.city || '';
        const district = school.properties.district || '';
        const additions = school.properties.additions || [];
        const image = school.properties.image || '';
        const [centerLon, centerLat] = getObjectCenter(school);

        if (!isValidSchool([centerLon, centerLat])) {
            return;
        }

        const localStreets = [];
        let meterEqual0 = 0;
        let meterLess30 = 0;
        let meterEqual30 = 0;
        let meterTotal = 0;

        streets.forEach(street => {
            if (street.geometry && street.geometry.type === 'LineString') {
                const svgCoords = street.geometry.coordinates.map(point => convertGeoToSVG(point[0], point[1], centerLon, centerLat));

                if (streetIntersectsCanvas(svgCoords)) {
                    const rawSpeed = street.properties.maxspeed || 0;
                    const speed = parseInt(rawSpeed, 10) || 0;
                    const length = streetGetLength(svgCoords);
                    const conditional = street.properties.conditional || null;

                    let calcLength = length;
                    let calcSpeed = speed;
                    if (conditional) {
                        if (conditional.range === CONFIG.limitRanges.all) {
                            calcSpeed = conditional.speed;
                        } else if ((conditional.range === CONFIG.limitRanges.morning) || (conditional.range === CONFIG.limitRanges.afternoon) || (conditional.range === CONFIG.limitRanges.partly)) {
                            calcSpeed = conditional.speed;
                            calcLength /= 2;
                        } else if (conditional.range === CONFIG.limitRanges.poor) {
                            calcSpeed = conditional.speed;
                            calcLength /= 4;
                        }
                    }

                    if (calcSpeed === 0) {
                        meterEqual0 += calcLength;
                    } else if (calcSpeed < 30) {
                        meterLess30 += calcLength;
                    } else if (calcSpeed === 30) {
                        meterEqual30 += calcLength;
                    }
                    meterTotal += length;

                    localStreets.push({
                        name: street.properties.title || '',
                        coords: svgCoords,
                        length,
                        speed: speed,
                        conditional
                    });
                }
            }
        });

        const visibleBuildings = buildings.filter(building => {
            const [lon, lat] = getObjectCenter(building);
            const center = convertGeoToSVG(lon, lat, centerLon, centerLat);

            return isInsideCanvas(center);
        });

        let localBuildings = [];
        visibleBuildings.forEach(building => {
//            console.log(building.properties);
            if (building.geometry && building.geometry.type === 'Polygon') {
                building.geometry.coordinates.forEach(singleBuilding => {
                    const svgCoords = singleBuilding.map(point => convertGeoToSVG(point[0], point[1], centerLon, centerLat));

                    localBuildings.push({
                        name: building.properties.title || '',
                        ref: building.properties.ref || '',
                        levels: building.properties.levels || 1,
                        coords: svgCoords
                    });
                });
            } else if (building.geometry && building.geometry.type === 'MultiPolygon') {
                building.geometry.coordinates.forEach(multiBuilding => {
                    multiBuilding.forEach(singleBuilding => {
                        const svgCoords = singleBuilding.map(point => convertGeoToSVG(point[0], point[1], centerLon, centerLat));

                        localBuildings.push({
                            name: building.properties.title || '',
                            ref: building.properties.ref || '',
                            levels: building.properties.levels || 1,
                            coords: svgCoords
                        });
                    });
                });
            } else {
                console.log(building);
                console.error('Building use wrong geometry type');
            }
        });
        if (localBuildings.length === 0) {
            const svgPoint = convertGeoToSVG(centerLon, centerLat, centerLon, centerLat);
            const svgCoords = [];
            svgCoords.push(svgPoint);

            localBuildings.push({
                name: title,
                ref: id,
                levels: 1,
                coords: svgCoords
            });
        }

        const visibleGrounds = grounds.filter(ground => {
            const [lon, lat] = getObjectCenter(ground);
            const center = convertGeoToSVG(lon, lat, centerLon, centerLat);

            return isInsideCanvas(center);
        });

        let localGrounds = [];
        visibleGrounds.forEach(ground => {
//            console.log(ground.properties);
            if (ground.geometry && (ground.geometry.type === 'Polygon')) {
                ground.geometry.coordinates.forEach(singleGround => {
                    const svgCoords = singleGround.map(point => convertGeoToSVG(point[0], point[1], centerLon, centerLat));

                    localGrounds.push({
                        name: ground.properties.title || '',
                        ref: ground.properties.ref || '',
                        coords: svgCoords
                    });
                });
            } else if (ground.geometry && (ground.geometry.type === 'MultiPolygon')) {
                ground.geometry.coordinates.forEach(multiGround => {
                    multiGround.forEach(singleGround => {
                        const svgCoords = singleGround.map(point => convertGeoToSVG(point[0], point[1], centerLon, centerLat));

                        localGrounds.push({
                            name: ground.properties.title || '',
                            ref: ground.properties.ref || '',
                            coords: svgCoords
                        });
                    });
                });
            } else if (ground.geometry && (ground.geometry.type === 'Point')) {
                const point = ground.geometry.coordinates;
                const svgPoint = convertGeoToSVG(point[0], point[1], centerLon, centerLat);
                const svgCoords = [];
                svgCoords.push(svgPoint);

                localGrounds.push({
                    name: ground.properties.title || '',
                    ref: ground.properties.ref || '',
                    coords: svgCoords
                });
            } else {
                console.log(ground);
                console.error('Ground use wrong geometry type');
            }
        });

        meterTotal -= meterEqual0;
        const protectionRate = meterTotal > 0 ? Math.round(((meterEqual30 + meterLess30) / meterTotal) * 100) : 50;
//        const score = Math.min(99, Math.max(10, Math.round(protectionRate * 0.8 + 20)));
        const score = protectionRate;

        let imagePath = '';
        if (image !== '') {
            imagePath = `dist/school-${String(id).toLowerCase()}.${image.split('.').slice(-1)[0]}`;
            if (!fs.existsSync(imagePath)) {
                console.warn(`\nImage file '${imagePath}' does not exist. Please download '${image}', rename it, and place it in the 'dist' directory.`);
            }
        }

        cards.push({
            id,
            title,
            type,
            address: addressStreet,
            zip: addressZIP,
            city: addressCity,
            district,
            additions,
            center: [centerLon, centerLat],
            score,
            image: imagePath,
            buildings: localBuildings,
            grounds: localGrounds,
            streets: localStreets,
//            metrics: {
//protectionRate: `${protectionRate}% Tempo 30 (${count30}/${meterTotal} Straßen)`,
//eveningSafety: protectionRate < 50 ? 'Lückenhaft (Kritisch)' : 'Ausreichend',
//mainRoadStatus: meterTotal - count30 > 0 ? 'Hauptstraße im Nahbereich' : 'Vollständig Tempo 30',
//reason: school.properties.grund || 'Unbekannt'
//            }
        });
    });
    console.log('');

    fs.mkdirSync(path.dirname(CONFIG.finalSchoolCards), { recursive: true });
    fs.writeFileSync(CONFIG.finalSchoolCards, JSON.stringify(cards/*, null, 2*/), 'utf8');

    console.log(`Done: ${Object.keys(cards).length} school cards saved in '${CONFIG.finalSchoolCards}'.`);
}

function compressFile() {
    fs.mkdirSync(path.dirname(CONFIG.compressedSchoolCards), { recursive: true });

    const input = fs.createReadStream(CONFIG.finalSchoolCards);
    const output = fs.createWriteStream(CONFIG.compressedSchoolCards);

    const gzip = zlib.createGzip();
//    const gzip = zlib.createBrotliCompress();
    input.pipe(gzip).pipe(output);

    input.on('error', (err) => console.error('Input error:', err));
    gzip.on('error', (err) => console.error('Compression error:', err));
    output.on('error', (err) => console.error('Output error:', err));
    output.on('finish', () => {
        console.log(`Done: Finale file distributed in '${CONFIG.compressedSchoolCards}'.`);

        const inputStats = fs.statSync(CONFIG.finalSchoolCards);
        const outputStats = fs.statSync(CONFIG.compressedSchoolCards);

        console.log(`  File size: ${outputStats.size} bytes (compression ratio ${Math.round(100 - (outputStats.size / inputStats.size * 100))}%).`);
    });
}

processData();
compressFile();