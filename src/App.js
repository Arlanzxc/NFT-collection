import React, { useEffect, useState } from "react";
import { ethers, BrowserProvider } from "ethers";
import abi from "./abi.json";
import "./App.css";

const contractAddress = "0xb7F9F38DC9b57f3E179499E68ea969bC7F43Bd43";
const IPFS_FOLDER_CID = "bafybeianah2exd7m47idjwuqwx6ueppkxu4ode57cse6u7pb4rf4xxze6y";

function App() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState(null);
  const [nfts, setNfts] = useState([]);

  const [fileId, setFileId] = useState("");

  const [search, setSearch] = useState("");
  const [filterGrade, setFilterGrade] = useState("");

  // Connect Wallet
  async function connectWallet() {
    if (window.ethereum) {
      const prov = new BrowserProvider(window.ethereum);
      await prov.send("eth_requestAccounts", []);
      const signer = await prov.getSigner();
      const address = await signer.getAddress();

      setProvider(prov);
      setSigner(signer);
      setAccount(address);

      const c = new ethers.Contract(contractAddress, abi, signer);
      setContract(c);

      console.log("Connected:", address);
    } else {
      alert("MetaMask not found");
    }
  }

  // Mint NFT
  async function mint() {
    if (!contract) return alert("Contract not loaded");
    if (!fileId) return alert("Enter File ID");

    const metadataURI = `ipfs://${IPFS_FOLDER_CID}/${fileId}.json`;

    try {
      const tx = await contract.mintMetadataOnly(account, metadataURI);
      await tx.wait();
      alert("NFT minted!");
      fetchNFTs();
    } catch (e) {
      console.error(e);
      alert("Mint error");
    }
  }

  // Fetch NFTs
  async function fetchNFTs() {
    if (!contract) return;

    let nextId = await contract.nextTokenId();
    nextId = Number(nextId);

    const items = [];

    for (let tokenId = 1; tokenId < nextId; tokenId++) {
      try {
        const owner = await contract.ownerOf(tokenId);
        const uri = await contract.tokenURI(tokenId);

        const httpURL = uri.replace("ipfs://", "https://ipfs.io/ipfs/");
        const res = await fetch(httpURL);
        const metadata = await res.json();

        let student = "";
        let program = "";
        let grade = "";

        if (metadata.attributes && Array.isArray(metadata.attributes)) {
          metadata.attributes.forEach(attr => {
            if (attr.trait_type === "Student") student = attr.value;
            if (attr.trait_type === "Program") program = attr.value;
            if (attr.trait_type === "Grade") grade = attr.value;
          });
        }

        let img = metadata.image;
        if (img.startsWith("ipfs://")) {
          img = img.replace("ipfs://", "https://ipfs.io/ipfs/");
        }

        items.push({
          tokenId,
          owner,
          name: metadata.name,
          student,
          program,
          grade,
          uri,
          image: img
        });
      } catch (e) {
        // token does not exist
      }
    }

    setNfts(items);
  }

  useEffect(() => {
    if (contract) fetchNFTs();
  }, [contract]);

  // Filtered NFTs
  const filteredNFTs = nfts.filter(nft => {
    const matchesSearch =
      nft.student?.toLowerCase().includes(search.toLowerCase()) ||
      nft.program?.toLowerCase().includes(search.toLowerCase()) ||
      nft.name?.toLowerCase().includes(search.toLowerCase());

    const matchesGrade =
      filterGrade === "" || nft.grade === filterGrade;

    return matchesSearch && matchesGrade;
  });

  // Render
  return (
    <div className="app-container">
      <h1>NFT Certificate Collection</h1>

      {!account && (
        <div className="connect-wallet">
          <button onClick={connectWallet}>Connect Wallet</button>
        </div>
      )}

      {account && (
        <>
          <div className="mint-section">
            <h2>Mint New Certificate</h2>
            <input
              type="number"
              placeholder="File ID (1-10)"
              value={fileId}
              onChange={(e) => setFileId(e.target.value)}
            />
            <br /><br />
            <button onClick={mint}>Mint</button>
          </div>

          <hr />

          <div className="search-filter">
            <input
              type="text"
              placeholder="Search by student or program"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
            >
              <option value="">All Grades</option>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
              <option value="D">D</option>
            </select>
          </div>

          <hr />

          <div className="gallery">
            {filteredNFTs.map(n => (
              <div key={n.tokenId} className="nft-card">
                <img src={n.image} alt={n.name} />
                <div className="nft-content">
                  <h3>{n.name}</h3>
                  <p><b>Student:</b> {n.student}</p>
                  <p><b>Program:</b> {n.program}</p>
                  <p><b>Grade:</b> {n.grade}</p>
                  <p><b>Owner:</b> {n.owner}</p>
                  <p><b>ID:</b> #{n.tokenId}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default App;
