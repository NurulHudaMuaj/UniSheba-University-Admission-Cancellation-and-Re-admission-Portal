export const workflows = {
CANCELLATION:[
  ['DEAN','Dean office approval','DEAN',1,null],
  ['PAYMENT','Payment verification','ACCOUNTS',2,null],
  ['HALL','Hall clearance','HALL',3,null],
  ['LIBRARY','Library clearance','LIBRARY',4,null],
  ['REGISTRAR','Registrar signature & register entry','REGISTRAR',5,null],
  ['ACADEMY','Academy document handover','ACADEMY',6,null],
  ['IT','IT cell cancellation completion','IT_CELL',7,null]
],
  READMISSION: [
    ["PAYMENT", "Payment verification", "ACCOUNTS", 1, null],
    ["DEAN", "Dean review", "DEAN", 2, null],
  ],
};
export const cancellationReasons = [
  "Personal circumstances",
  "Financial hardship",
  "Continuing at another institution",
  "Other",
];
export const readmissionReasons = [
  "Financial hardship",
  "Own illness",
  "Exam participated but incomplete / failed",
];
export const docsByReason = {
  "Financial hardship": ["Certified financial hardship certificate"],
  "Own illness": ["Medical certificate", "Prescription"],
  "Exam participated but incomplete / failed": [
    "Exam admit card",
    "Controller of Examinations failure letter",
  ],
};
export const returnedDocs = [
  "SSC certificate",
  "SSC marksheet",
  "HSC certificate",
  "HSC marksheet",
  "Testimonial",
  "Submitted photographs",
];
