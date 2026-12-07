//! Deterministic Rust/Wasm engine for Euro Smokehouse Melbourne.
//! Computes exact integer-gram cured yield & wholesale smoke-chamber batch lead times.

/// Estimate finished cured weight in grams from raw green weight (integer math, zero float drift).
/// `yield_bps`: basis points (e.g. 6800 = 68.00% cured yield after beechwood smoking).
#[no_mangle]
pub extern "C" fn cured_yield_grams(raw_grams: u32, yield_bps: u32) -> u32 {
    let clamped_bps = if yield_bps > 10_000 { 10_000 } else { yield_bps };
    ((raw_grams as u64 * clamped_bps as u64) / 10_000) as u32
}

/// Estimate wholesale turnaround days for a custom trade smoking order (kg).
#[no_mangle]
pub extern "C" fn wholesale_lead_days(total_kg: u32, is_cold_smoke: u32) -> u32 {
    let base_days = if is_cold_smoke != 0 { 10 } else { 4 };
    let extra = total_kg / 120;
    base_days + extra
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calculates_exact_cured_yield() {
        assert_eq!(cured_yield_grams(10_000, 6800), 6_800);
        assert_eq!(cured_yield_grams(25_000, 7200), 18_000);
    }

    #[test]
    fn calculates_lead_days() {
        assert_eq!(wholesale_lead_days(50, 0), 4);
        assert_eq!(wholesale_lead_days(50, 1), 10);
        assert_eq!(wholesale_lead_days(240, 1), 12);
    }
}
