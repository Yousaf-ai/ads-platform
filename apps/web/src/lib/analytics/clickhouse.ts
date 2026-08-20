/**
 * ClickHouse event writer for high-volume impression/click/conversion events.
 *
 * The MVP writes events to Postgres (`impressions`/`clicks`/`conversions`).
 * Above ~10M events/day, Postgres becomes the bottleneck for analytics. This
 * module writes the same events to ClickHouse (via the HTTP interface) for
 * fast aggregated reads, and is the target the tracking endpoints should use
 * once provisioned.
 *
 * Provisioning:
 *   - Deploy ClickHouse (self-hosted or ClickHouse Cloud).
 *   - Set CLICKHOUSE_URL + CLICKHOUSE_USER + CLICKHOUSE_PASSWORD.
 *   - Create the events table (DDL below).
 *
 * DDL:
 *   CREATE TABLE ad_events (
 *     event_type Enum8('impression'=1,'click'=2,'conversion'=3),
 *     auction_id String,
 *     ad_id UUID,
 *     campaign_id UUID,
 *     placement_id UUID,
 *     publisher_org_id UUID,
 *     advertiser_org_id UUID,
 *     price_micro UInt64,
 *     geo LowCardinality(String),
 *     os LowCardinality(String),
 *     device LowCardinality(String),
 *     ts DateTime
 *   ) ENGINE = MergeTree PARTITION BY toYYYYMMDD(ts) ORDER BY (ts, campaign_id);
 */

export interface AdEvent {
  event_type: "impression" | "click" | "conversion";
  auction_id: string;
  ad_id: string;
  campaign_id: string;
  placement_id: string;
  publisher_org_id: string;
  advertiser_org_id: string;
  price_micro: number;
  geo: string | null;
  os: string | null;
  device: string | null;
  ts: string; // ISO timestamp
}

let endpoint: string | null | undefined;

function getEndpoint(): string | null {
  if (endpoint !== undefined) return endpoint;
  const url = process.env.CLICKHOUSE_URL;
  const user = process.env.CLICKHOUSE_USER;
  const password = process.env.CLICKHOUSE_PASSWORD;
  if (!url || !user || !password) {
    endpoint = null;
    return null;
  }
  endpoint = `${url.replace(/\/$/, "")}/?user=${encodeURIComponent(user)}&password=${encodeURIComponent(password)}`;
  return endpoint;
}

/**
 * Insert a batch of events into ClickHouse via the HTTP interface (JSONEachRow).
 * Returns true if written, false if ClickHouse isn't configured (caller falls
 * back to Postgres).
 */
export async function writeEventsBatch(events: AdEvent[]): Promise<boolean> {
  const url = getEndpoint();
  if (!url || events.length === 0) return false;
  try {
    const res = await fetch(`${url}&query=${encodeURIComponent(
      "INSERT INTO ad_events FORMAT JSONEachRow"
    )}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: events.map((e) => JSON.stringify(e)).join("\n"),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Helper to build an event row from a tracking payload. */
export function buildEvent(input: Partial<AdEvent> & Pick<AdEvent, "event_type" | "auction_id">): AdEvent {
  return {
    event_type: input.event_type,
    auction_id: input.auction_id,
    ad_id: input.ad_id ?? "",
    campaign_id: input.campaign_id ?? "",
    placement_id: input.placement_id ?? "",
    publisher_org_id: input.publisher_org_id ?? "",
    advertiser_org_id: input.advertiser_org_id ?? "",
    price_micro: input.price_micro ?? 0,
    geo: input.geo ?? null,
    os: input.os ?? null,
    device: input.device ?? null,
    ts: input.ts ?? new Date().toISOString(),
  };
}
