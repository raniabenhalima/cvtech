import { useState, useRef } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import { DashboardModal } from "@uppy/react";
// CSS styles for Uppy components are loaded via CDN or handled by the component itself
import AwsS3 from "@uppy/aws-s3";
import French from "@uppy/locales/lib/fr_FR";
import type { UploadResult } from "@uppy/core";
import { Button } from "@/components/ui/button";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>
  ) => void;
  buttonClassName?: string;
  children: ReactNode;
}

/**
 * A file upload component that renders as a button and provides a modal interface for
 * file management.
 * 
 * Features:
 * - Renders as a customizable button that opens a file upload modal
 * - Provides a modal interface for:
 *   - File selection
 *   - File preview
 *   - Upload progress tracking
 *   - Upload status display
 * 
 * The component uses Uppy under the hood to handle all file upload functionality.
 * All file management features are automatically handled by the Uppy dashboard modal.
 * 
 * @param props - Component props
 * @param props.maxNumberOfFiles - Maximum number of files allowed to be uploaded
 *   (default: 1)
 * @param props.maxFileSize - Maximum file size in bytes (default: 10MB)
 * @param props.onGetUploadParameters - Function to get upload parameters (method and URL).
 *   Typically used to fetch a presigned URL from the backend server for direct-to-S3
 *   uploads.
 * @param props.onComplete - Callback function called when upload is complete. Typically
 *   used to make post-upload API calls to update server state and set object ACL
 *   policies.
 * @param props.buttonClassName - Optional CSS class name for the button
 * @param props.children - Content to be rendered inside the button
 */
export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760, // 10MB default
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  
  const [uppy] = useState(() =>
    new Uppy({
      locale: {
        ...French,
        strings: {
          ...French.strings,
          // Personnalisation du texte d'upload
          dropPasteFiles: "Déposer vos fichiers",
          browse: "naviguer",
        },
      },
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
      },
      autoProceed: false,
    })
      .use(AwsS3, {
        shouldUseMultipart: false,
        getUploadParameters: onGetUploadParameters,
      })
      .on("complete", (result) => {
        onComplete?.(result);
      })
  );

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      for (let i = 0; i < files.length; i++) {
        uppy.addFile({
          name: files[i].name,
          type: files[i].type,
          data: files[i],
        });
      }
      setShowModal(true);
    }
  };

  return (
    <div>
      {/* Input file séparé pour navigation directe */}
      <input
        ref={fileInputRef}
        type="file"
        multiple={maxNumberOfFiles > 1}
        accept=".pdf,.doc,.docx"
        onChange={handleFileInputChange}
        className="hidden"
      />
      
      <Button
        onClick={() => fileInputRef.current?.click()}
        className={buttonClassName}
        data-testid="button-browse-files"
      >
        📁 Parcourir les fichiers
      </Button>

      <DashboardModal
        uppy={uppy}
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
        showLinkToFileUploadResult={false}
        hideProgressDetails={false}
        hideUploadButton={false}
        hideCancelButton={false}
        hidePauseResumeButton={false}
        showRemoveButtonAfterComplete={false}
        note="Formats supportés : PDF, DOCX (max 10MB par fichier)"
        theme="light"
        width={750}
        height={550}
      />
    </div>
  );
}
