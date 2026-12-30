import receiptStyles from "../css/CashierReceipt.css?raw";

export type ReceiptFormat = "letter" | "thermal";

export function printCashierReceipt(receipt: HTMLElement, format: ReceiptFormat, title: string) {
  const frame = document.createElement("iframe");
  frame.title = "Impresión del corte de caja";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;inset:auto 0 0 auto";
  document.body.append(frame);
  const target = frame.contentWindow;
  const printDocument = frame.contentDocument;

  if (!target || !printDocument) {
    frame.remove();
    throw new Error("No se pudo preparar el documento de impresión.");
  }

  printDocument.documentElement.lang = "es-MX";
  printDocument.title = title;
  const style = printDocument.createElement("style");
  style.textContent = receiptStyles + (format === "thermal" ? THERMAL : LETTER) + PRINT;
  printDocument.head.append(style);
  printDocument.body.append(printDocument.importNode(receipt, true));
  target.addEventListener("afterprint", () => frame.remove(), { once: true });
  try {
    target.focus();
    target.print();
  } catch (error) {
    frame.remove();
    throw error;
  }
}

const LETTER = `
@page { size: letter portrait; margin: 12mm; }
body { margin: 0; }
.cashier-receipt { font-size: 10pt; }
`;

const THERMAL = `
@page { size: auto; margin: 0; }
body { margin: 1mm 4mm; width: 72mm; }
.cashier-receipt { font-size: 8.5pt; }
.cashier-receipt__heading { text-align: center; }
`;

const PRINT = `
body { font-family: Arial, sans-serif; color: #000; }
.cashier-receipt :is(h1,h2) { break-after: avoid; }
.cashier-receipt :is(tr, dl > div, .cashier-receipt__amount) { break-inside: avoid; }
.cashier-receipt thead { display: table-header-group; }
`;

