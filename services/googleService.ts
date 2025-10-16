// @ts-nocheck
const SCOPES = 'https://www.googleapis.com/auth/drive.file';

let tokenClient;
let timeMateFolderId = null;

export const initTokenClient = (callback) => {
  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
  if (!GOOGLE_CLIENT_ID) {
    console.error("Google Client ID is not configured. Google Drive features will be unavailable.");
    return null;
  }
  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: SCOPES,
    callback: callback,
  });
  return tokenClient;
};

const gapiInit = async () => {
    if (!window.gapi.client.getToken()) {
       if (!tokenClient) {
           throw new Error("Google API client not initialized. Is the Client ID missing?");
       }
       tokenClient.requestAccessToken();
    }
    
    const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
    if (!GOOGLE_API_KEY) {
        throw new Error("Google API Key not configured.");
    }
    await window.gapi.client.init({
        apiKey: GOOGLE_API_KEY,
        discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
    });
};


const createTimeMateFolder = async () => {
    try {
        const response = await window.gapi.client.drive.files.create({
            resource: {
                name: 'TimeMate Notes',
                mimeType: 'application/vnd.google-apps.folder'
            },
            fields: 'id'
        });
        return response.result.id;
    } catch (err) {
        console.error("Error creating TimeMate folder", err);
        throw err;
    }
};

const getTimeMateFolderId = async () => {
    if (timeMateFolderId) {
        return timeMateFolderId;
    }

    try {
        const response = await window.gapi.client.drive.files.list({
            q: "mimeType='application/vnd.google-apps.folder' and name='TimeMate Notes' and trashed=false",
            fields: 'files(id, name)',
        });
        
        if (response.result.files.length > 0) {
            timeMateFolderId = response.result.files[0].id;
            return timeMateFolderId;
        } else {
            timeMateFolderId = await createTimeMateFolder();
            return timeMateFolderId;
        }
    } catch (err) {
        console.error("Error finding TimeMate folder", err);
        throw err;
    }
};

export const uploadFileToDrive = async (file, title, currentTokenClient) => {
    if(!window.gapi.client?.drive) {
       await gapiInit();
    }
    
    const folderId = await getTimeMateFolderId();
    
    const metadata = {
        name: title || file.name,
        parents: [folderId],
    };
    
    const reader = new FileReader();
    return new Promise((resolve, reject) => {
        reader.onload = async (e) => {
            const fileContent = e.target.result.split(',')[1];
            
            const boundary = '-------314159265358979323846';
            const delimiter = "\r\n--" + boundary + "\r\n";
            const close_delim = "\r\n--" + boundary + "--";

            var multipartRequestBody =
                delimiter +
                'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
                JSON.stringify(metadata) +
                delimiter +
                'Content-Type: ' + file.type + '\r\n' +
                'Content-Transfer-Encoding: base64\r\n' +
                '\r\n' +
                fileContent +
                close_delim;

            try {
                const response = await window.gapi.client.request({
                    'path': 'https://www.googleapis.com/upload/drive/v3/files',
                    'method': 'POST',
                    'params': {'uploadType': 'multipart'},
                    'headers': {'Content-Type': 'multipart/related; boundary="' + boundary + '"'},
                    'body': multipartRequestBody
                });
                
                // Add webViewLink to the response
                const fileId = response.result.id;
                const fileDetails = await window.gapi.client.drive.files.get({
                    fileId: fileId,
                    fields: 'webViewLink'
                });

                resolve({ ...response.result, webViewLink: fileDetails.result.webViewLink });

            } catch(err) {
                 // If token is expired, refresh it
                if (err.status === 401 && currentTokenClient) {
                   currentTokenClient.requestAccessToken({ prompt: '' });
                }
                reject(err);
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

export const deleteFileFromDrive = async (fileId, currentTokenClient) => {
     if(!window.gapi.client?.drive) {
       await gapiInit();
    }
    try {
        await window.gapi.client.drive.files.delete({
            fileId: fileId
        });
    } catch (err) {
        if (err.status === 401 && currentTokenClient) {
            currentTokenClient.requestAccessToken({ prompt: '' });
        }
        throw err;
    }
};