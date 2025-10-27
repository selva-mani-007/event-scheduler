import { useState, useMemo, useEffect } from 'react'; // <-- We've added useEffect
import { 
  CalendarDays, 
  Clock, 
  MapPin, 
  AlignLeft, 
  Mail, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Users,
  Check
} from 'lucide-react';

// --- Utility Functions (No changes here) ---

// (These are the helper functions to build the calendar grid)
const getDaysInMonth = (year, month) => {
  return new Date(year, month + 1, 0).getDate();
};
const getWeekday = (year, month, day) => {
  return new Date(year, month, day).getDay();
};
const getMonthName = (month) => {
  return new Date(0, month).toLocaleString('en-US', { month: 'long' });
};
const today = new Date();
today.setHours(0, 0, 0, 0); // Normalize today's date

// --- Main App Component ---

function App() {
  const [currentDate, setCurrentDate] = useState(new Date());
  // Start with an empty array. Events will be loaded from the DB.
  const [events, setEvents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // Add a loading state

  // --- NEW: DATA FETCHING FROM SERVER ---
  // This useEffect hook runs once when the app first loads
  useEffect(() => {
    // Define an async function to fetch events from our server
    const fetchEvents = async () => {
      try {
        // Call the /events endpoint on our Node.js server
        const response = await fetch('http://localhost:4000/events');
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const data = await response.json();
        
        // Convert date strings from the database back into real Date objects
        const eventsWithDates = data.map(event => ({
          ...event,
          date: new Date(event.date), // Mongoose stores dates as ISO strings
          id: event._id // Use the MongoDB _id as the React key
        }));

        setEvents(eventsWithDates); // Load all events from DB into our React state
        console.log('Success: Events loaded from database!', eventsWithDates);
      } catch (error) {
        console.error('Error fetching events:', error);
      } finally {
        setIsLoading(false); // Stop loading, whether success or error
      }
    };

    fetchEvents(); // Call the function
  }, []); // The empty array [] means this runs only once on mount

  // --- Calendar Logic (No changes here) ---

  const currentMonthName = useMemo(() => {
    return getMonthName(currentDate.getMonth());
  }, [currentDate]);

  const currentYear = useMemo(() => {
    return currentDate.getFullYear();
  }, [currentDate]);

  const daysInMonth = useMemo(() => {
    return getDaysInMonth(currentYear, currentDate.getMonth());
  }, [currentYear, currentDate.getMonth()]);

  const firstDayOfMonth = useMemo(() => {
    return getWeekday(currentYear, currentDate.getMonth(), 1);
  }, [currentYear, currentDate.getMonth()]);

  const changeMonth = (offset) => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate);
      newDate.setMonth(newDate.getMonth() + offset);
      return newDate;
    });
  };

  // --- Event CRUD Handlers ---

  // UPDATED addEvent function
  const addEvent = (newEvent) => {
    // 1. Send the event to our Node.js server's /send-invite endpoint
    fetch('http://localhost:4000/send-invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newEvent), // Send the new event data
    })
    .then(response => response.json())
    .then(data => {
      // The server will send back the event it just saved (with a real _id)
      if (data.event) {
        const savedEvent = data.event;
        
        // Convert the date string from the server back into a Date object
        // and use the MongoDB _id as our React 'id'
        const eventWithDate = {
          ...savedEvent,
          date: new Date(savedEvent.date),
          id: savedEvent._id 
        };
        
        // Add the *real* event (from the DB) to our local React state
        // This keeps the frontend and backend perfectly in sync
        setEvents(prevEvents => [...prevEvents, eventWithDate]);
        
        console.log('Server response:', data.message);
        console.log('Event added to UI:', eventWithDate);
      } else {
        // Handle any error message from the server
        console.error('Server returned an error:', data.message);
      }
    })
    .catch((error) => {
      // Handle network errors
      console.error('Error sending invite:', error);
    });
    
    // We no longer add the event to the state immediately.
    // We wait for the server to confirm it's saved.
  };

  // (These functions are still simulated. To make them real,
  // we would need to build DELETE /events/:id and PUT /events/:id
  // endpoints on our Node.js server.)
  const updateEvent = (updatedEvent) => {
    console.log("Simulating event update (local only):", updatedEvent);
    setEvents(events.map(event => event.id === updatedEvent.id ? updatedEvent : event));
  };

  const deleteEvent = (eventId) => {
    console.log("Simulating event delete (local only):", eventId);
    setEvents(events.filter(event => event.id !== eventId));
  };

  // --- Modal Handlers (No changes here) ---

  const handleDateClick = (date) => {
    setSelectedDate(date);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedDate(null);
  };

  // --- Render App ---

  if (isLoading) {
    return (
      <div className="app-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Loading your calendar...</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      <div className="calendar-card">
        <CalendarHeader
          monthName={currentMonthName}
          year={currentYear}
          onPrevMonth={() => changeMonth(-1)}
          onNextMonth={() => changeMonth(1)}
          onToday={() => setCurrentDate(new Date())}
        />
        <CalendarGrid
          firstDayOfMonth={firstDayOfMonth}
          daysInMonth={daysInMonth}
          currentMonth={currentDate.getMonth()}
          currentYear={currentYear}
          events={events}
          onDateClick={handleDateClick}
        />
      </div>
      {isModalOpen && (
        <EventModal
          date={selectedDate}
          events={events}
          onClose={closeModal}
          onAddEvent={addEvent}
          onUpdateEvent={updateEvent}
          onDeleteEvent={deleteEvent}
        />
      )}
    </div>
  );
}

// --- Sub-Components (Minor updates for consistency) ---

function CalendarHeader({ monthName, year, onPrevMonth, onNextMonth, onToday }) {
  return (
    <div className="calendar-header">
      <div className="header-left">
        <span className="calendar-icon"><CalendarDays size={24} /></span>
        <h1 className="header-title">Event Scheduler</h1>
        <button onClick={onToday} className="today-button">Today</button>
      </div>
      <div className="header-right">
        <h2 className="current-month-year">{monthName} {year}</h2>
        <div className="nav-buttons">
          <button onClick={onPrevMonth} className="nav-button" aria-label="Previous month">
            <ChevronLeft size={20} />
          </button>
          <button onClick={onNextMonth} className="nav-button" aria-label="Next month">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}

function CalendarGrid({ firstDayOfMonth, daysInMonth, currentMonth, currentYear, events, onDateClick }) {
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  // Create empty slots for days before the 1st
  const emptySlots = Array(firstDayOfMonth).fill(null);
  
  // Create day slots for the current month
  const daySlots = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className="calendar-grid-container">
      <div className="calendar-weekdays">
        {weekdays.map(day => (
          <div key={day} className="weekday-header">{day}</div>
        ))}
      </div>
      <div className="calendar-days-grid">
        {emptySlots.map((_, index) => (
          <div key={`empty-${index}`} className="calendar-day empty"></div>
        ))}
        {daySlots.map(day => {
          const date = new Date(currentYear, currentMonth, day);
          date.setHours(0, 0, 0, 0); // Normalize date
          
          const isToday = date.getTime() === today.getTime();
          
          // Find events for this specific day
          const eventsForDay = events.filter(event => {
            const eventDate = new Date(event.date);
            return eventDate.getDate() === day &&
                   eventDate.getMonth() === currentMonth &&
                   eventDate.getFullYear() === currentYear;
          });

          return (
            <CalendarDay
              key={day}
              day={day}
              date={date}
              isToday={isToday}
              events={eventsForDay}
              onDateClick={() => onDateClick(date)}
            />
          );
        })}
      </div>
    </div>
  );
}

function CalendarDay({ day, date, isToday, events, onDateClick }) {
  return (
    <div className={`calendar-day ${isToday ? 'today' : ''}`} onClick={onDateClick}>
      <span className="day-number">{day}</span>
      <div className="event-dots-container">
        {events.slice(0, 3).map(event => ( // Show max 3 dots
          <div key={event.id} className="event-dot"></div>
        ))}
        {events.length > 3 && (
          <div className="event-dot-more">+</div>
        )}
      </div>
    </div>
  );
}

function EventModal({ date, events, onClose, onAddEvent, onUpdateEvent, onDeleteEvent }) {
  const [view, setView] = useState('list'); // 'list' or 'form'
  
  // CRITICAL FIX: Memoized filter for events
  // This recalculates *only* when the date or events array changes.
  const eventsForSelectedDate = useMemo(() => {
    if (!date) return [];
    return events
      .filter(event => {
        const eventDate = new Date(event.date);
        return eventDate.getDate() === date.getDate() &&
               eventDate.getMonth() === date.getMonth() &&
               eventDate.getFullYear() === date.getFullYear();
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date)); // Sort by time
  }, [date, events]);

  const formattedDate = date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="modal-close-button" aria-label="Close modal">
          <X size={24} />
        </button>
        
        <div className="modal-header">
          <h2>{formattedDate}</h2>
          <div className="view-toggle">
            <button 
              className={`view-toggle-button ${view === 'list' ? 'active' : ''}`}
              onClick={() => setView('list')}
            >
              Events ({eventsForSelectedDate.length})
            </button>
            <button 
              className={`view-toggle-button ${view === 'form' ? 'active' : ''}`}
              onClick={() => setView('form')}
            >
              Add New Event
            </button>
          </div>
        </div>
        
        {view === 'list' ? (
          <div className="event-list-container">
            {eventsForSelectedDate.length > 0 ? (
              <ul className="event-list">
                {eventsForSelectedDate.map(event => (
                  <li key={event.id} className="event-list-item">
                    <div className="event-time-location">
                      <span className="event-time">
                        <Clock size={14} />
                        {/* Format time from the full Date object */}
                        {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="event-location">
                        <MapPin size={14} />
                        {event.location || 'No location'}
                      </span>
                    </div>
                    <h3 className="event-title">{event.title}</h3>
                    <p className="event-description">{event.description || 'No description'}</p>
                    {event.invitees && event.invitees.length > 0 && (
                       <div className="event-invitees">
                         <Users size={14} />
                         <span>{event.invitees.join(', ')}</span>
                       </div>
                    )}
                    <div className="event-actions">
                      <button 
                        className="event-action-button"
                        onClick={() => onDeleteEvent(event.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="no-events-message">No events scheduled for this day.</p>
            )}
          </div>
        ) : (
          <EventForm 
            selectedDate={date} 
            onAddEvent={(newEvent) => {
              onAddEvent(newEvent);
              setView('list'); // Switch back to list view after adding
            }} 
          />
        )}
      </div>
    </div>
  );
}

function EventForm({ selectedDate, onAddEvent }) {
  // Pre-fill the date from the selectedDate prop
  const yyyy = selectedDate.getFullYear();
  const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
  const dd = String(selectedDate.getDate()).padStart(2, '0');
  const initialDate = `${yyyy}-${mm}-${dd}`;

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate); // Should always be the YYYY-MM-DD
  const [time, setTime] = useState('12:00');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [invitees, setInvitees] = useState('');
  const [setReminder, setSetReminder] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Combine date and time into a single Date object
    const [year, month, day] = date.split('-').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    // Note: month is 0-indexed for Date constructor
    const eventDate = new Date(year, month - 1, day, hours, minutes);

    // Create the new event object to send to the server
    const newEvent = {
      // id is no longer needed; MongoDB will create _id
      title,
      date: eventDate.toISOString(), // Send as a standard ISO string
      location,
      description,
      invitees, // Send the raw string; server will split it
      setReminder,
    };
    
    onAddEvent(newEvent);

    // Reset form
    setTitle('');
    setTime('12:00');
    setLocation('');
    setDescription('');
    setInvitees('');
    setSetReminder(false);
  };

  return (
    <form className="event-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="title" className="form-label">Event Title</label>
        <div className="form-input-container">
          <input
            type="text"
            id="title"
            className="form-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Team Meeting"
            required
          />
        </div>
      </div>
      
      <div className="form-row">
        <div className="form-group form-group-half">
          <label htmlFor="date" className="form-label">Date</label>
          <div className="form-input-container">
            <input
              type="date"
              id="date"
              className="form-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>
        <div className="form-group form-group-half">
          <label htmlFor="time" className="form-label">Time</label>
          <div className="form-input-container">
            <input
              type="time"
              id="time"
              className="form-input"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />
          </div>
        </div>
      </div>
      
      <div className="form-group">
        <label htmlFor="location" className="form-label">Location</label>
        <div className="form-input-container">
          <span className="form-input-icon"><MapPin size={16} /></span>
          <input
            type="text"
            id="location"
            className="form-input with-icon"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g., Conference Room A"
          />
        </div>
      </div>
      
      <div className="form-group">
        <label htmlFor="description" className="form-label">Description</label>
        <div className="form-input-container">
           <span className="form-input-icon"><AlignLeft size={16} /></span>
          <textarea
            id="description"
            className="form-input with-icon"
            rows="3"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., Quarterly review and planning..."
          ></textarea>
        </div>
      </div>
      
      <div className="form-group">
        <label htmlFor="invitees" className="form-label">Invite Guests (via Email)</label>
        <div className="form-input-container">
          <span className="form-input-icon"><Mail size={16} /></span>
          <input
            type="text"
            id="invitees"
            className="form-input with-icon"
            value={invitees}
            onChange={(e) => setInvitees(e.target.value)}
            placeholder="Comma-separated emails: guest1@example.com, ..."
          />
        </div>
      </div>
      
      <div className="form-group-checkbox">
        <input
          type="checkbox"
          id="reminder"
          className="form-checkbox"
          checked={setReminder}
          onChange={(e) => setSetReminder(e.target.checked)}
        />
        <label htmlFor="reminder" className="form-label-checkbox">
          Set Reminder (15 mins before event)
        </label>
      </div>
      
      <p className="form-reminder-note">
        *Email invites & reminders are sent via the server.
      </p>
      
      <button type="submit" className="submit-button">
        <Check size={18} />
        Create Event
      </button>
    </form>
  );
}

export default App;

