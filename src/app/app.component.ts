import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { NativeAudio } from '@capacitor-community/native-audio';

type UploadedFileType = {
  soundName: string;
  title: string;
  uri: string;
  soundID: string;
  isCustom: boolean;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'CapAudioExample';
  private uploadedFileName = '';
  private platform: 'ios' | 'android' = 'android';
  private preloadedAssets: Set<string> = new Set();

  onFileSelect(event: any) {
    console.log(event);
    const file = event.target.files[0];
    if (!file) return;

    try {
      this.uploadedFileName = file.name;
      console.log(`Verarbeite Datei: ${file.name}`);

      const filePath = `ringtones/${file.name}`;

      const uploadedSound: UploadedFileType = {
        soundName: file.name.replace(/\.[^/.]+$/, ""),
        title: file.name.replace(/\.[^/.]+$/, ""),
        uri: this.platform === 'ios' ? `ringtones/${file.name}` : filePath,
        soundID: filePath,
        isCustom: true
      };

      // this.addToUIImmediately(uploadedSound);

      // this.isCustom = true;
      // this.eventEmitterService.emit<string>(
      //   'selectedSound',
      //   this.platform === 'ios' ? uploadedSound.soundName : uploadedSound.uri
      // );

      // console.log(`Sound sofort zur Liste hinzugefügt: ${uploadedSound.title}`);

      this.saveFileInBackground(file, filePath, uploadedSound)
        .catch(error => {
          console.error('Fehler beim Speichern der Datei:', error);
          // this.removeFromUIOnError(uploadedSound);
        });

    } catch (error) {
      console.error('Fehler beim Hochladen der Datei:', error);
    }

    event.target.value = '';
  }

  private async saveFileInBackground(file: File, filePath: string, uploadedSound: UploadedFileType): Promise<void> {
    try {
      // Base64 konvertieren
      const base64Data = await this.convertFileToBase64(file);

      // Datei speichern
      await Filesystem.writeFile({
        path: filePath,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true
      });

      console.log(`Datei erfolgreich gespeichert: ${filePath}`);

      if (this.platform === 'android') {
        this.preloadAudio(uploadedSound).catch(error => {
          console.warn('Fehler beim Preloaden des Audio:', error);
        });
      }

    } catch (error) {
      console.error('Fehler beim Speichern der Datei:', error);
      throw error;
    }
  }

  private convertFileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        resolve(base64String.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  private async preloadAudio(ringtone: any) {
    if (this.preloadedAssets.has(ringtone.title)) {
      return; // Bereits geladen
    }

    try {
      let assetPath = ringtone.uri;

      if (!ringtone.uri.startsWith('content://')) {
        console.log('no content uri', ringtone)
        const fileUri = await Filesystem.getUri({
          path: ringtone.uri,
          directory: Directory.Documents
        });
        assetPath = fileUri.uri;
      }

      console.log('try to preload now')

      await NativeAudio.preload({
        assetId: ringtone.title,
        assetPath: assetPath,
        audioChannelNum: 1,
        isUrl: true
      });

      await NativeAudio.play({ assetId: ringtone.title})
      console.log('should play now')

      this.preloadedAssets.add(ringtone.title);
      console.log(`Preloaded: ${ringtone.title}`);

    } catch (error: any) {
      console.error(`Preload Fehler für ${ringtone.title}:`, error);
    }
  }

  onUpload() {
  }
}
