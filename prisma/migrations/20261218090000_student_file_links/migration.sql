-- Web links (GitHub, websites, demos) in Files, next to uploaded files. Existing files are unchanged.
ALTER TABLE "StudentFile" ADD COLUMN "externalUrl" TEXT;
