const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;
const dataFile = path.join(__dirname, 'data.json');

app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname));

function readData() {
  if (!fs.existsSync(dataFile)) {
    return { gallery: [], about: 'Professional photographer focused on elegant, timeless imagery. More content coming soon.' };
  }

  try {
    const raw = fs.readFileSync(dataFile, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery : [],
      about: parsed.about || 'Professional photographer focused on elegant, timeless imagery. More content coming soon.'
    };
  } catch (error) {
    return { gallery: [], about: 'Professional photographer focused on elegant, timeless imagery. More content coming soon.' };
  }
}

function writeData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

app.get('/api/content', (req, res) => {
  res.json(readData());
});

app.post('/api/gallery', (req, res) => {
  const data = readData();
  const item = req.body;

  if (!item || !item.image || !item.category || !item.caption) {
    return res.status(400).json({ error: 'Missing gallery item fields.' });
  }

  const newItem = {
    id: item.id || `img-${Date.now()}`,
    category: item.category,
    image: item.image,
    caption: item.caption
  };

  data.gallery.unshift(newItem);
  writeData(data);
  res.json(data.gallery);
});

app.delete('/api/gallery/:id', (req, res) => {
  const data = readData();
  data.gallery = data.gallery.filter((item) => item.id !== req.params.id);
  writeData(data);
  res.json(data.gallery);
});

app.post('/api/about', (req, res) => {
  const data = readData();
  const text = req.body.about || '';
  data.about = text.trim() || 'Professional photographer focused on elegant, timeless imagery. More content coming soon.';
  writeData(data);
  res.json({ about: data.about });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
