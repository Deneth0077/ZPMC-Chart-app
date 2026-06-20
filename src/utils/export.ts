import { toPng, toSvg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { useOrgStore } from '@/store/useOrgStore';

// Helper to download a file in browser
const downloadFile = (dataUrl: string, fileName: string) => {
  const link = document.createElement('a');
  link.download = fileName;
  link.href = dataUrl;
  link.click();
};

// Internal helper to temporarily fit view, capture, and restore viewport bounds
const executeFullBoundsExport = async (
  element: HTMLElement,
  exportFn: (el: HTMLElement, options: any) => Promise<string>
): Promise<string> => {
  const reactFlow = useOrgStore.getState().reactFlowInstance;
  
  let originalViewport = null;
  if (reactFlow) {
    // 1. Save original viewport (pan and zoom offsets)
    originalViewport = reactFlow.getViewport();
    
    // 2. Instantly zoom to fit all nodes with comfortable padding
    reactFlow.fitView({ padding: 0.08, duration: 0 });
    
    // 3. Wait a brief moment (150ms) for React Flow to reposition elements in DOM
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  // 4. Inject temporary styles to clean up canvas clutter (dots, handles, buttons)
  const styleEl = document.createElement('style');
  styleEl.id = 'export-styles-override';
  styleEl.innerHTML = `
    .react-flow__handle { display: none !important; }
    .react-flow__background { display: none !important; }
    .react-flow__controls { display: none !important; }
    .react-flow__attribution { display: none !important; }
    button { display: none !important; }
    .react-flow__pane { background-color: #ffffff !important; }
  `;
  document.head.appendChild(styleEl);

  // Determine theme background
  const isDark = document.documentElement.classList.contains('dark');
  const bgColor = isDark ? '#0b0f19' : '#ffffff';

  try {
    // 5. Capture the element image with high-definition settings
    const dataUrl = await exportFn(element, {
      backgroundColor: bgColor,
      quality: 1.0,
      pixelRatio: 3, // Generates ultra-crisp resolution for clean readability
      cacheBust: true,
      style: {
        transform: 'scale(1)',
      }
    });
    
    return dataUrl;
  } finally {
    // 6. Clean up the injected styles
    styleEl.remove();
    
    // 7. Restore original viewport offsets immediately
    if (reactFlow && originalViewport) {
      reactFlow.setViewport(originalViewport, { duration: 0 });
    }
  }
};

export const exportToPng = async (elementSelector: string, fileName: string = 'org-chart.png') => {
  const element = document.querySelector(elementSelector) as HTMLElement;
  if (!element) return;

  try {
    const dataUrl = await executeFullBoundsExport(element, toPng);
    downloadFile(dataUrl, fileName);
  } catch (error) {
    console.error('Failed to export PNG:', error);
  }
};

export const exportToSvg = async (elementSelector: string, fileName: string = 'org-chart.svg') => {
  const element = document.querySelector(elementSelector) as HTMLElement;
  if (!element) return;

  try {
    const dataUrl = await executeFullBoundsExport(element, toSvg);
    downloadFile(dataUrl, fileName);
  } catch (error) {
    console.error('Failed to export SVG:', error);
  }
};

export const exportToPdf = async (elementSelector: string, fileName: string = 'org-chart.pdf') => {
  const element = document.querySelector(elementSelector) as HTMLElement;
  if (!element) return;

  try {
    const dataUrl = await executeFullBoundsExport(element, toPng);

    const pdf = new jsPDF('landscape', 'mm', 'a4');
    const imgWidth = 297; // A4 landscape width in mm
    const imgHeight = 210; // A4 landscape height in mm
    
    pdf.addImage(dataUrl, 'PNG', 0, 0, imgWidth, imgHeight);
    pdf.save(fileName);
  } catch (error) {
    console.error('Failed to export PDF:', error);
  }
};

export const exportToJson = (data: any, fileName: string = 'org-structure.json') => {
  try {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(data, null, 2)
    )}`;
    downloadFile(jsonString, fileName);
  } catch (error) {
    console.error('Failed to export JSON:', error);
  }
};
