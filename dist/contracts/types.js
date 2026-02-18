/**
 * TypeScript interfaces for contract return types.
 */
/** Job status enum matching the Escrow contract */
export var JobStatus;
(function (JobStatus) {
    JobStatus[JobStatus["Open"] = 0] = "Open";
    JobStatus[JobStatus["Accepted"] = 1] = "Accepted";
    JobStatus[JobStatus["Submitted"] = 2] = "Submitted";
    JobStatus[JobStatus["Confirmed"] = 3] = "Confirmed";
    JobStatus[JobStatus["Cancelled"] = 4] = "Cancelled";
})(JobStatus || (JobStatus = {}));
//# sourceMappingURL=types.js.map