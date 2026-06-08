import React, { useState, useEffect, useRef } from 'react';
import { Shield, ShieldAlert, Phone, MapPin, Radio, BellOff, Settings, Users, History, CheckCircle2, Volume2 } from 'lucide-react';
import Pusher from 'pusher-js';
import './App.css';

const PUSHER_KEY = "34412e1086e403946a90";
const PUSHER_CLUSTER = "ap2";

export default function App() {
  const [isEmergency, setIsEmergency] = useState(false);
  const [contact, setContact] = useState(localStorage.getItem('emergencyContact') || '+91 7483198135');
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [newContact, setNewContact] = useState(contact);
  const [audioReady, setAudioReady] = useState(false); // Tracks if phone sound is unlocked
  const [logs, setLogs] = useState([
    { time: 'Initialization', text: 'SurakshaWeb Security Engine Ready.', status: 'info' }
  ]);
  const [coordinates, setCoordinates] = useState({ lat: 12.9716, lng: 77.5946 });

  const audioRef = useRef(null);
  const channelRef = useRef(null); 

  const addLog = (text, status = 'info') => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [{ time, text, status }, ...prev]);
  };

  // Mobile Audio Warm-up Trigger Function
  const initializeMobileAudio = () => {
    if (audioRef.current) {
      // Play and immediately pause to bypass mobile browser autoplay blocks
      audioRef.current.play()
        .then(() => {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
          setAudioReady(true);
          addLog('🔊 Mobile Hardware Audio Stream Unlocked successfully!', 'success');
        })
        .catch(() => {
          addLog('❌ Audio warm-up failed. Please check browser configurations.', 'danger');
        });
    }
  };

  useEffect(() => {
    // 1. Initializing standard emergency alarm sound path
    audioRef.current = new Audio('https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg');
    audioRef.current.loop = true;

    // 2. Setting up network pipe
    const pusher = new Pusher(PUSHER_KEY, { 
      cluster: PUSHER_CLUSTER,
      forceTLS: true
    });
    
    const channel = pusher.subscribe('private-safety-channel');
    channelRef.current = channel;

    addLog('Connected to Cloud Synchronization Pipeline.', 'success');

    // 3. Catching the incoming SOS push data packet
    channel.bind('client-trigger-sos', (data) => {
      setIsEmergency(true);
      setCoordinates({ lat: data.lat, lng: data.lng });
      addLog(`🚨 INBOUND SOS PACKET SIGNAL RECEIVED FOR TARGET NODE: ${data.targetPhoneNumber}`, 'danger');
      
      if (audioRef.current) {
        audioRef.current.play().catch(() => {
          addLog('⚠️ Audio engine blocked. Press the "Sync Audio Pipeline" button!', 'warning');
        });
      }
    });

    channel.bind('client-cancel-sos', () => {
      setIsEmergency(false);
      addLog('✅ Remote safe status verified. Silencing terminal.', 'success');
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe('private-safety-channel');
    };
  }, []);

  useEffect(() => {
    let interval;
    if (isEmergency) {
      interval = setInterval(() => {
        setCoordinates(prev => ({
          lat: prev.lat + (Math.random() - 0.5) * 0.001,
          lng: prev.lng + (Math.random() - 0.5) * 0.001,
        }));
      }, 4000);
    }
    return () => clearInterval(interval);
  }, [isEmergency]);

  const triggerSOS = () => {
    addLog(`Broadcasting distress signals to primary node: ${contact}`, 'warning');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setCoordinates({ lat, lng });
          sendPusherEvent('client-trigger-sos', { lat, lng, targetPhoneNumber: contact });
        },
        () => {
          sendPusherEvent('client-trigger-sos', { lat: 12.9716, lng: 77.5946, targetPhoneNumber: contact });
        }
      );
    }
  };

  const cancelSOS = () => {
    sendPusherEvent('client-cancel-sos', {});
  };

  const sendPusherEvent = (eventName, eventData) => {
    if (channelRef.current) {
      channelRef.current.trigger(eventName, eventData);
      if (eventName === 'client-trigger-sos') {
        setIsEmergency(true);
        addLog('🚨 Outbound SOS successfully pushed to Cloud Router.', 'danger');
        if (audioRef.current) audioRef.current.play().catch(() => {});
      } else if (eventName === 'client-cancel-sos') {
        setIsEmergency(false);
        addLog('✅ Standby loop commands sent.', 'success');
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
      }
    }
  };

  const saveContact = (e) => {
    e.preventDefault();
    setContact(newContact);
    localStorage.setItem('emergencyContact', newContact);
    setIsEditingContact(false);
    addLog(`Receiver directory re-mapped to: ${newContact}`, 'info');
  };

  return (
    <div className={`app-container ${isEmergency ? 'emergency-mode' : 'safe-mode'}`}>
      <header className="app-header">
        <div className="header-logo">
          <div className="logo-icon-box"><Shield size={22} /></div>
          <div>
            <h1>SURAKSHA<span className="accent-text">WEB</span></h1>
            <p>Device Network Controller Panel</p>
          </div>
        </div>
        <div>
          <span className="status-badge">
            <span className="status-dot"></span>
            {isEmergency ? 'SOS Broadcast Active' : 'System Guard Online'}
          </span>
        </div>
      </header>

      <main className="dashboard-grid">
        <div className="control-column">
          
          {/* Mobile Hardware Audio Primer Card */}
          <div className="card info-card" style={{ borderColor: audioReady ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)' }}>
            <h3 className="card-title"><Volume2 size={16} /> Mobile Sound Sync</h3>
            <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '12px', lineHeight: '1.4' }}>
              Mobile browsers block incoming alarm sounds until you interact with the page framework directly.
            </p>
            <button 
              onClick={initializeMobileAudio} 
              className="save-btn" 
              style={{ backgroundColor: audioReady ? '#10b981' : '#f59e0b', width: '100%' }}
            >
              {audioReady ? '🟢 Sound Engine Active' : '⚡ Connect Audio Stream'}
            </button>
          </div>

          <div className="card console-card">
            <h2 className="card-title"><Radio size={16} /> Hardware Switch Simulator</h2>
            {!isEmergency ? (
              <button onClick={triggerSOS} className="sos-btn trigger">
                <ShieldAlert size={48} />
                <span>TRIGGER SOS</span>
              </button>
            ) : (
              <button onClick={cancelSOS} className="sos-btn safe">
                <BellOff size={48} />
                <span>I AM SAFE</span>
              </button>
            )}
          </div>

          <div className="card info-card">
            <h3 className="card-title"><Settings size={16} /> Device Configurations</h3>
            {isEditingContact ? (
              <form onSubmit={saveContact} className="contact-form">
                <input
                  type="text"
                  value={newContact}
                  onChange={(e) => setNewContact(e.target.value)}
                  className="custom-input"
                  required
                />
                <div className="form-actions">
                  <button type="submit" className="save-btn">Save Number</button>
                  <button type="button" onClick={() => setIsEditingContact(false)} className="cancel-btn">Cancel</button>
                </div>
              </form>
            ) : (
              <div className="contact-display-box">
                <div className="contact-info">
                  <div className="contact-icon"><Users size={16} /></div>
                  <div>
                    <label>Active Guardian Number</label>
                    <span className="contact-value">{contact}</span>
                  </div>
                </div>
                <button onClick={() => { setNewContact(contact); setIsEditingContact(true); }} className="edit-btn">
                  Edit
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="telemetry-column">
          <div className="card map-card">
            <div className="map-header">
              <h3 className="card-title"><MapPin size={16} /> Live Telemetry Grid Map</h3>
              <div className="coordinates-readout">
                {coordinates.lat.toFixed(4)}°N, {coordinates.lng.toFixed(4)}°E
              </div>
            </div>
            <div className="mock-map-sandbox">
              <div className="map-grid-lines"></div>
              {isEmergency && <div className="radar-sweep-line"></div>}
              <div className="map-target-marker">
                <span className="ping-ring"></span>
                <div className="marker-core"><Shield size={18} /></div>
                <span className="marker-label">Active Node Trace</span>
              </div>
            </div>
          </div>

          <div className="card log-card">
            <h3 className="card-title"><History size={16} /> Hardware Register Transaction Logs</h3>
            <div className="log-console-box">
              {logs.map((log, idx) => (
                <div key={idx} className="log-row">
                  <span className="log-time">{log.time}</span>
                  <span className={`log-text status-${log.status}`}>{log.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
