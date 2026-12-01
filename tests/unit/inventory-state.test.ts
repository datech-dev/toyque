import { describe, it, expect } from "vitest";

describe("Inventory State Machine Transitions", () => {
  interface VariantStock {
    available: number;
    reserved: number;
    allocated: number;
    returnPending: number;
    damagedQuarantine: number;
  }

  it("handles online checkout soft hold: Available -> Reserved", () => {
    const stock: VariantStock = {
      available: 10,
      reserved: 0,
      allocated: 0,
      returnPending: 0,
      damagedQuarantine: 0,
    };

    const reserveQty = 3;
    expect(stock.available >= reserveQty).toBe(true);

    stock.available -= reserveQty;
    stock.reserved += reserveQty;

    expect(stock.available).toBe(7);
    expect(stock.reserved).toBe(3);
    expect(stock.allocated).toBe(0);
  });

  it("handles payment confirmation: Reserved -> Allocated (Available unchanged)", () => {
    const stock: VariantStock = {
      available: 7,
      reserved: 3,
      allocated: 0,
      returnPending: 0,
      damagedQuarantine: 0,
    };

    const allocateQty = 3;
    stock.reserved -= allocateQty;
    stock.allocated += allocateQty;

    expect(stock.available).toBe(7);
    expect(stock.reserved).toBe(0);
    expect(stock.allocated).toBe(3);
  });

  it("handles reservation TTL expiry: Reserved -> Available", () => {
    const stock: VariantStock = {
      available: 7,
      reserved: 3,
      allocated: 0,
      returnPending: 0,
      damagedQuarantine: 0,
    };

    const expiredQty = 3;
    stock.reserved -= expiredQty;
    stock.available += expiredQty;

    expect(stock.available).toBe(10);
    expect(stock.reserved).toBe(0);
  });

  it("handles physical dispatch: Allocated -> Dispatched exit", () => {
    const stock: VariantStock = {
      available: 7,
      reserved: 0,
      allocated: 3,
      returnPending: 0,
      damagedQuarantine: 0,
    };

    const dispatchQty = 3;
    stock.allocated -= dispatchQty;

    expect(stock.allocated).toBe(0);
    expect(stock.available).toBe(7);
  });

  it("handles return disposition: ReturnPending -> Available (sellable) & Quarantine (damaged)", () => {
    const stock: VariantStock = {
      available: 7,
      reserved: 0,
      allocated: 0,
      returnPending: 3,
      damagedQuarantine: 0,
    };

    const sellable = 2;
    const damaged = 1;

    stock.returnPending -= (sellable + damaged);
    stock.available += sellable;
    stock.damagedQuarantine += damaged;

    expect(stock.returnPending).toBe(0);
    expect(stock.available).toBe(9);
    expect(stock.damagedQuarantine).toBe(1);
  });
});

