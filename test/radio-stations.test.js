// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { createStations } from "../src/integration/stations.js";
import { STATION_IDS } from "@aerobeat/web-ui/screens";

const offline = async () => { throw new Error("not deployed"); };
const api = { serverTime: offline, listStations: offline, stationSchedule: offline };

test("without the station routes the fixture supplies sixteen stations, now playing and the next three", async (t) => {
  const stations = createStations({ api });
  t.after(() => stations.close());
  assert.deepEqual(stations.list(), []);
  await stations.load();
  assert.equal(stations.fixture, true);
  assert.deepEqual(stations.list().map((s) => s.id), [...STATION_IDS]);
  assert.deepEqual(stations.list("neon").map((s) => s.id), ["neon-drive"]);
  const station = await stations.open("warm-up-wave");
  assert.equal(station.next.length, 3);
  assert.equal(station.cover, null);
  assert.equal(stations.station("warm-up-wave"), station, "unchanged facts keep the same record");
});

test("tune in queues the current slot's song at the station position", async () => {
  const stations = createStations({ api });
  const playlist = await stations.tuneIn("chill-flow");
  assert.equal(playlist.station.id, "chill-flow");
  assert.equal(playlist.maps.length, 1);
  const position = playlist.station.positionMs();
  assert.ok(position >= 0 && position < playlist.maps[0].seconds * 1000);
  stations.useLibrarySong({ collectionId: "c", packageId: "p" });
  assert.deepEqual((await stations.tuneIn("chill-flow")).maps[0].library, { collectionId: "c", packageId: "p" });
});
