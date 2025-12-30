import fs from 'fs/promises';
import path from 'path';
import pdfParse from 'pdf-parse';
import EPub from 'epub2';
import sharp from 'sharp';

/**
 * ファイルメタデータ抽出サービス
 * PDF、EPUBファイルからメタデータと書影を抽出
 */
export class MetadataService {
  
  /**
   * ファイルからメタデータを抽出
   * @param {string} filePath - ファイルパス
   * @returns {Promise<Object>} メタデータオブジェクト
   */
  async extractMetadata(filePath) {
    try {
      const fileExtension = path.extname(filePath).toLowerCase();
      const stats = await fs.stat(filePath);
      
      const baseMetadata = {
        fileName: path.basename(filePath),
        filePath: filePath,
        fileSize: stats.size,
        lastModified: stats.mtime,
        extractedAt: new Date()
      };

      switch (fileExtension) {
        case '.pdf':
          return await this.extractPdfMetadata(filePath, baseMetadata);
        case '.epub':
          return await this.extractEpubMetadata(filePath, baseMetadata);
        default:
          throw new Error(`サポートされていないファイル形式: ${fileExtension}`);
      }
    } catch (error) {
      console.error('メタデータ抽出エラー:', error);
      throw new Error(`メタデータ抽出に失敗しました: ${error.message}`);
    }
  }

  /**
   * PDFファイルからメタデータを抽出
   * @param {string} filePath - PDFファイルパス
   * @param {Object} baseMetadata - 基本メタデータ
   * @returns {Promise<Object>} PDFメタデータ
   */
  async extractPdfMetadata(filePath, baseMetadata) {
    try {
      const dataBuffer = await fs.readFile(filePath);
      const pdfData = await pdfParse(dataBuffer);
      
      const metadata = {
        ...baseMetadata,
        type: 'pdf',
        title: pdfData.info?.Title || path.basename(filePath, '.pdf'),
        authors: this.formatAuthors(pdfData.info?.Author),
        subject: pdfData.info?.Subject || null,
        creator: pdfData.info?.Creator || null,
        producer: pdfData.info?.Producer || null,
        creationDate: pdfData.info?.CreationDate || null,
        modificationDate: pdfData.info?.ModDate || null,
        pageCount: pdfData.numpages || 0,
        textContent: pdfData.text ? pdfData.text.substring(0, 1000) : null // 最初の1000文字のみ
      };

      // 書影抽出を試行（PDFの場合は最初のページ）
      try {
        metadata.coverImage = await this.extractPdfCover(filePath);
      } catch (coverError) {
        console.warn('PDF書影抽出に失敗:', coverError.message);
        metadata.coverImage = null;
      }

      return metadata;
    } catch (error) {
      throw new Error(`PDF解析エラー: ${error.message}`);
    }
  }

  /**
   * EPUBファイルからメタデータを抽出
   * @param {string} filePath - EPUBファイルパス
   * @param {Object} baseMetadata - 基本メタデータ
   * @returns {Promise<Object>} EPUBメタデータ
   */
  async extractEpubMetadata(filePath, baseMetadata) {
    return new Promise((resolve, reject) => {
      try {
        const epub = new EPub(filePath);
        
        epub.on('end', () => {
          const metadata = {
            ...baseMetadata,
            type: 'epub',
            title: epub.metadata.title || path.basename(filePath, '.epub'),
            authors: this.formatAuthors(epub.metadata.creator),
            description: epub.metadata.description || null,
            publisher: epub.metadata.publisher || null,
            publishedDate: epub.metadata.date || null,
            language: epub.metadata.language || null,
            isbn: this.extractIsbn(epub.metadata.identifier),
            rights: epub.metadata.rights || null,
            subjects: epub.metadata.subject ? (Array.isArray(epub.metadata.subject) ? epub.metadata.subject : [epub.metadata.subject]) : []
          };

          // 書影抽出を試行
          this.extractEpubCoverFromEpub(epub)
            .then(coverImage => {
              metadata.coverImage = coverImage;
              resolve(metadata);
            })
            .catch(coverError => {
              console.warn('EPUB書影抽出に失敗:', coverError.message);
              metadata.coverImage = null;
              resolve(metadata);
            });
        });

        epub.on('error', (error) => {
          reject(new Error(`EPUB解析エラー: ${error.message}`));
        });

        epub.parse();
      } catch (error) {
        reject(new Error(`EPUB解析エラー: ${error.message}`));
      }
    });
  }

  /**
   * 著者情報を統一フォーマットに変換
   * @param {string|Array} authors - 著者情報
   * @returns {string} フォーマット済み著者名
   */
  formatAuthors(authors) {
    if (!authors) return '';
    
    if (Array.isArray(authors)) {
      return authors.join(', ');
    }
    
    if (typeof authors === 'string') {
      return authors;
    }
    
    return '';
  }

  /**
   * ISBN情報を抽出
   * @param {string|Array} identifier - 識別子情報
   * @returns {string|null} ISBN
   */
  extractIsbn(identifier) {
    if (!identifier) return null;
    
    const identifiers = Array.isArray(identifier) ? identifier : [identifier];
    
    for (const id of identifiers) {
      if (typeof id === 'string' && (id.includes('isbn') || id.includes('ISBN'))) {
        // ISBN形式を抽出（数字とハイフンのみ）
        const isbnMatch = id.match(/[\d-]{10,17}/);
        return isbnMatch ? isbnMatch[0] : null;
      }
    }
    
    return null;
  }

  /**
   * PDFから書影を抽出（プレースホルダー実装）
   * @param {string} filePath - PDFファイルパス
   * @returns {Promise<Object|null>} 書影情報
   */
  async extractPdfCover(filePath) {
    // 注意: PDF書影抽出は複雑なため、現在はプレースホルダー実装
    // 実際の実装では pdf2pic や pdf-poppler などのライブラリが必要
    console.warn('PDF書影抽出は未実装です');
    return null;
  }

  /**
   * EPUBから書影を抽出（epub2ライブラリ用）
   * @param {Object} epub - EPUB オブジェクト
   * @returns {Promise<Object|null>} 書影情報
   */
  async extractEpubCoverFromEpub(epub) {
    return new Promise((resolve) => {
      try {
        // 書影を取得
        epub.getImage(epub.metadata.cover, (error, data, mimeType) => {
          if (error || !data) {
            console.warn('EPUB書影取得エラー:', error?.message || '書影データなし');
            resolve(null);
            return;
          }

          // 書影を複数サイズで生成
          this.generateCoverSizes(data, mimeType)
            .then(coverImages => resolve(coverImages))
            .catch(resizeError => {
              console.warn('書影リサイズエラー:', resizeError.message);
              resolve({
                original: {
                  buffer: data,
                  format: mimeType || 'image/jpeg'
                },
                sizes: {}
              });
            });
        });
      } catch (error) {
        console.warn('EPUB書影抽出エラー:', error.message);
        resolve(null);
      }
    });
  }

  /**
   * 書影を複数サイズで生成
   * @param {Buffer} imageBuffer - 画像バッファ
   * @param {string} mimeType - MIMEタイプ
   * @returns {Promise<Object>} 書影情報
   */
  async generateCoverSizes(imageBuffer, mimeType) {
    const sizes = {
      small: { width: 150, height: 200 },
      medium: { width: 300, height: 400 },
      large: { width: 600, height: 800 }
    };

    const coverImages = {};
    
    for (const [sizeName, dimensions] of Object.entries(sizes)) {
      try {
        const resizedBuffer = await sharp(imageBuffer)
          .resize(dimensions.width, dimensions.height, {
            fit: 'inside',
            withoutEnlargement: true
          })
          .jpeg({ quality: 85 })
          .toBuffer();
        
        coverImages[sizeName] = {
          buffer: resizedBuffer,
          width: dimensions.width,
          height: dimensions.height,
          format: 'jpeg'
        };
      } catch (resizeError) {
        console.warn(`書影リサイズエラー (${sizeName}):`, resizeError.message);
      }
    }

    return {
      original: {
        buffer: imageBuffer,
        format: mimeType || 'image/jpeg'
      },
      sizes: coverImages
    };
  }

  /**
   * 書影ファイルを保存
   * @param {Object} coverImage - 書影データ
   * @param {string} bookId - 書籍ID
   * @returns {Promise<Object>} 保存された書影のURL情報
   */
  async saveCoverImage(coverImage, bookId) {
    if (!coverImage) return null;

    try {
      const uploadDir = 'uploads/covers';
      await fs.mkdir(uploadDir, { recursive: true });

      const coverUrls = {};

      // 各サイズの書影を保存
      if (coverImage.sizes) {
        for (const [sizeName, imageData] of Object.entries(coverImage.sizes)) {
          const fileName = `book-${bookId}-${sizeName}.jpg`;
          const filePath = path.join(uploadDir, fileName);
          
          await fs.writeFile(filePath, imageData.buffer);
          coverUrls[sizeName] = `/uploads/covers/${fileName}`;
        }
      }

      // オリジナル画像も保存
      if (coverImage.original) {
        const ext = coverImage.original.format.includes('png') ? 'png' : 'jpg';
        const fileName = `book-${bookId}-original.${ext}`;
        const filePath = path.join(uploadDir, fileName);
        
        await fs.writeFile(filePath, coverImage.original.buffer);
        coverUrls.original = `/uploads/covers/${fileName}`;
      }

      return coverUrls;
    } catch (error) {
      throw new Error(`書影保存エラー: ${error.message}`);
    }
  }

  /**
   * サポートされているファイル形式かチェック
   * @param {string} filePath - ファイルパス
   * @returns {boolean} サポート状況
   */
  isSupportedFormat(filePath) {
    const supportedExtensions = ['.pdf', '.epub'];
    const extension = path.extname(filePath).toLowerCase();
    return supportedExtensions.includes(extension);
  }

  /**
   * ファイル存在チェック
   * @param {string} filePath - ファイルパス
   * @returns {Promise<boolean>} 存在状況
   */
  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}

// シングルトンインスタンスをエクスポート
export const metadataService = new MetadataService();