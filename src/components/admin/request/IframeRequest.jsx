import { ExternalLink } from "lucide-react";

const IframeRequest = ({ url, className }) => {
  return (
    <div
      className={`relative flex flex-col rounded-lg overflow-hidden shadow-sm bg-white border border-gray-200 ${className}`}
    >
      <iframe
        src={url}
        title="Preview PDF"
        width="100%"
        height="100%"
        className="block flex-1 min-h-[300px] md:min-h-[500px]"
      ></iframe>
      {/* Most phone browsers cannot render a PDF inside an iframe, so offer the file directly. */}
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="md:hidden flex items-center justify-center gap-2 border-t border-gray-100 bg-white py-3 text-sm font-bold text-[#4318FF]"
        >
          <ExternalLink className="h-4 w-4" />
          Buka dokumen di tab baru
        </a>
      )}
    </div>
  );
};

export default IframeRequest;
