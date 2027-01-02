import { describe, expect, it } from "vitest";
import {
  cleanToken,
  decodeAttribution,
  describeVisit,
  encodeAttribution,
  externalReferrerHost,
  readGaClientId,
} from "./attribution";

const NOW = new Date("2027-01-02T13:00:00.000Z");

describe("describeVisit", () => {
  it("takes the campaign tag as the source", () => {
    const visit = describeVisit({
      pathname: "/products",
      search: "?utm_source=facebook&utm_medium=cpc&utm_campaign=ramadan",
      referrer: "https://www.facebook.com/",
      host: "sallatix.ma",
      now: NOW,
    });
    expect(visit.source).toBe("facebook");
    expect(visit.medium).toBe("cpc");
    expect(visit.campaign).toBe("ramadan");
    expect(visit.landingPath).toBe("/products?utm_source=facebook&utm_medium=cpc&utm_campaign=ramadan");
    expect(visit.firstVisitAt).toBe(NOW.toISOString());
  });

  it("keeps the campaign name as the advertiser wrote it", () => {
    const visit = describeVisit({
      pathname: "/ar",
      search: "?utm_source=Instagram&utm_campaign=Ramadan-Sale",
      host: "sallatix.ma",
      now: NOW,
    });
    expect(visit.source).toBe("Instagram");
    expect(visit.campaign).toBe("Ramadan-Sale");
    expect(visit.medium).toBeNull();
  });

  it("calls an outside referrer a referral", () => {
    const visit = describeVisit({
      pathname: "/",
      referrer: "https://www.google.com/search?q=sallatix",
      host: "sallatix.ma",
      now: NOW,
    });
    expect(visit.source).toBe("google.com");
    expect(visit.medium).toBe("referral");
    expect(visit.campaign).toBeNull();
    expect(visit.referrer).toBe("https://www.google.com/search?q=sallatix");
  });

  it("does not mistake the store's own pages for a source", () => {
    const visit = describeVisit({
      pathname: "/cart",
      referrer: "https://sallatix.ma/products/quelque-chose",
      host: "sallatix.ma",
      now: NOW,
    });
    expect(visit.source).toBe("direct");
    expect(visit.medium).toBe("none");
  });

  it("records a visit with no tag and no referrer as direct", () => {
    const visit = describeVisit({ pathname: "/", host: "sallatix.ma", now: NOW });
    expect(visit.source).toBe("direct");
    expect(visit.medium).toBe("none");
    expect(visit.campaign).toBeNull();
    expect(visit.referrer).toBeNull();
  });

  it("works the same on the Arabic tree", () => {
    const visit = describeVisit({
      pathname: "/ar/products",
      search: "?utm_source=tiktok&utm_medium=social",
      host: "sallatix.ma",
      now: NOW,
    });
    expect(visit.source).toBe("tiktok");
    expect(visit.medium).toBe("social");
    expect(visit.landingPath).toBe("/ar/products?utm_source=tiktok&utm_medium=social");
  });

  it("ignores an empty campaign parameter", () => {
    const visit = describeVisit({
      pathname: "/",
      search: "?utm_source=&utm_campaign=%20",
      host: "sallatix.ma",
      now: NOW,
    });
    expect(visit.source).toBe("direct");
    expect(visit.campaign).toBeNull();
  });
});

describe("externalReferrerHost", () => {
  it("drops www and treats subdomains of the store as internal", () => {
    expect(externalReferrerHost("https://www.lemonde.fr/article", "sallatix.ma")).toBe("lemonde.fr");
    expect(externalReferrerHost("https://shop.sallatix.ma/x", "sallatix.ma")).toBeNull();
    expect(externalReferrerHost("https://www.sallatix.ma/x", "sallatix.ma")).toBeNull();
  });

  it("ignores something that is not a URL", () => {
    expect(externalReferrerHost("not a url", "sallatix.ma")).toBeNull();
    expect(externalReferrerHost("", "sallatix.ma")).toBeNull();
  });
});

describe("cleanToken", () => {
  it("trims, collapses whitespace and drops control characters", () => {
    expect(cleanToken("  face\nbook  ")).toBe("facebook");
    expect(cleanToken("   ")).toBeNull();
    expect(cleanToken(null)).toBeNull();
  });
});

describe("cookie round trip", () => {
  it("survives encode and decode", () => {
    const visit = describeVisit({
      pathname: "/products",
      search: "?utm_source=facebook&utm_medium=cpc&utm_campaign=ramadan%20sale",
      host: "sallatix.ma",
      now: NOW,
    });
    const decoded = decodeAttribution(encodeAttribution(visit));
    expect(decoded).toEqual(visit);
  });

  it("returns null for a missing or damaged cookie", () => {
    expect(decodeAttribution(undefined)).toBeNull();
    expect(decodeAttribution("")).toBeNull();
    expect(decodeAttribution("not json")).toBeNull();
    expect(decodeAttribution(encodeURIComponent(JSON.stringify({ source: "facebook" })))).toBeNull();
  });

  it("refuses a record whose timestamp is not a date", () => {
    const raw = encodeURIComponent(
      JSON.stringify({
        source: "facebook",
        landingPath: "/",
        firstVisitAt: "yesterday",
      }),
    );
    expect(decodeAttribution(raw)).toBeNull();
  });
});

describe("readGaClientId", () => {
  it("reads the client id out of the _ga cookie", () => {
    expect(readGaClientId("GA1.1.123456789.1699999999")).toBe("123456789.1699999999");
  });

  it("rejects anything that is not a _ga cookie", () => {
    expect(readGaClientId(undefined)).toBeNull();
    expect(readGaClientId("GA1.1")).toBeNull();
    expect(readGaClientId("GS1.1.123.456")).toBeNull();
  });
});
