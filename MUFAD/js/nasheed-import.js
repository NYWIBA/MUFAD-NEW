document.addEventListener("DOMContentLoaded", function() {
    const db = window.supabaseClient;
    
    const importButton = document.getElementById(
        "importNasheedCatalogueButton"
    );
    
    const message = document.getElementById(
        "nasheedImportMessage"
    );
    
    if (!db || !importButton || !message) {
        console.error("Nasheed importer elements or Supabase client missing.");
        return;
    }
    
    importButton.addEventListener("click", async function() {
        importButton.disabled = true;
        importButton.textContent = "Importing catalogue...";
        message.textContent = "Connecting securely to the Nasheed catalogue. Please wait.";
        
        try {
            const { data, error } = await db.functions.invoke(
                "nasheed-catalogue-import",
                {
                    body: {}
                }
            );
            
            if (error) {
                let details = error.message || "The import request failed.";
                
                if (error.context) {
                    try {
                        const response = error.context;
                        const responseData = await response.json();
                        
                        if (responseData.error) {
                            details = responseData.error;
                        }
                    } catch (_) {
                        // Keep the original error message.
                    }
                }
                
                throw new Error(details);
            }
            
            if (!data || data.success !== true) {
                throw new Error(
                    data?.error || "The catalogue import was unsuccessful."
                );
            }
            
            message.textContent =
                "Import completed successfully! " +
                "Catalogue tracks: " + data.catalogue_total +
                " | Newly imported: " + data.imported +
                " | Skipped: " + data.skipped +
                " | Existing or duplicates: " + data.existing_or_duplicate +
                ". All imported tracks remain unpublished pending rights review.";
            
        } catch (error) {
            console.error("Nasheed import error:", error);
            
            message.textContent =
                "Import failed: " +
                (error.message || "Please check your connection and try again.");
            
        } finally {
            importButton.disabled = false;
            importButton.textContent = "Import Nasheed Catalogue";
        }
    });
});