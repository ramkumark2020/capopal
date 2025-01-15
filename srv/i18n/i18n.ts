import { ResourceManager, TextBundle } from "@sap/textbundle";
export abstract class I18n {
    /**
     * Initialize the resource manager
     */
    static initialize() {
        I18n._resourceManager = new ResourceManager("i18n");
    }
    /**
     * Read string from i18n properties file
     */
    public static async getTextfromi18n(sTextCode: string, aParams?: Array<string>): Promise<string> {
        const oPromise = new Promise<string>((resolve) => {
            I18n._resourceManager.loadTextBundle("en_EN").then((oBundle: TextBundle) => {
                resolve(oBundle.getText(sTextCode, aParams));
            });
        });

        return oPromise;
    }

    private static _resourceManager: ResourceManager;
}
