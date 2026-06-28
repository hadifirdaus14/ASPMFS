const fs = require('fs');
const fsPromises = require('fs').promises; // Needed for modern async file reading
const path = require('path');
const pdfExtraction = require('pdf-extraction');
const mammoth = require('mammoth');

const extractTextFromFile = async (filePath) => {
  try {
    // 1. Safety Check: Ensure the file actually exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`The file could not be found on the server: ${filePath}`);
    }

    const extension = path.extname(filePath).toLowerCase();
    
    // 2. PDF Handling
    if (extension === '.pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfExtraction(dataBuffer);
      return data.text;
    } 
    
    // 3. DOCX Handling
    if (extension === '.docx') {
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value;
    }

    // 4. ✨ NEW: Plain Text & Code Handling (.cpp, .py, .java, .js, etc.)
    const codeExtensions = ['.cpp', '.c', '.h', '.java', '.py', '.js', '.ts', '.txt', '.html', '.css', '.sql'];
    
    if (codeExtensions.includes(extension)) {
      // Read the code natively as a UTF-8 string
      const textContent = await fsPromises.readFile(filePath, 'utf8');
      return textContent;
    }

    throw new Error(`Unsupported file format (${extension}). Please upload .pdf, .docx, or code files.`);
  } catch (error) {
    throw new Error(`Parser Error: ${error.message}`);
  }
};

module.exports = { extractTextFromFile };