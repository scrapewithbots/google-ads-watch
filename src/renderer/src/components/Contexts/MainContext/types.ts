export type TMainServerEvents = {
    type: "LICENSE_VALIDATED",
    payload: { 
        licenseKey: string,
    }
} 