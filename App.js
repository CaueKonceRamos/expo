import { StatusBar } from 'expo-status-bar';
import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const defaultParticipants = Array.from({ length: 5 }, () => '');

export default function App() {
  const [screen, setScreen] = useState('auth');
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [calendars, setCalendars] = useState([]);
  const [calendarForm, setCalendarForm] = useState({ name: '', participants: defaultParticipants });
  const [selectedCalendarId, setSelectedCalendarId] = useState(null);
  const [participantIndex, setParticipantIndex] = useState(0);
  const [availabilityForm, setAvailabilityForm] = useState({ workDays: [], start: '09:00', end: '17:00' });
  const [eventForm, setEventForm] = useState({ title: '', day: 'Mon', start: '09:00', end: '10:00' });
  const [alert, setAlert] = useState('');

  const selectedCalendar = calendars.find((item) => item.id === selectedCalendarId);

  const commonFreeDays = useMemo(() => {
    if (!selectedCalendar || selectedCalendar.participants.length === 0) return [];
    return daysOfWeek.filter((day) =>
      selectedCalendar.participants.every((person) => !person.workDays.includes(day))
    );
  }, [selectedCalendar]);

  const commonWorkingWindow = useMemo(() => {
    if (!selectedCalendar || selectedCalendar.participants.length === 0) return null;
    const minutes = selectedCalendar.participants.map((person) => ({
      start: parseTime(person.start),
      end: parseTime(person.end),
    }));
    const maxStart = Math.max(...minutes.map((item) => item.start));
    const minEnd = Math.min(...minutes.map((item) => item.end));
    if (maxStart < minEnd) {
      return `${formatTime(maxStart)} - ${formatTime(minEnd)}`;
    }
    return 'Sem janela de horário comum';
  }, [selectedCalendar]);

  function parseTime(value) {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  }

  function formatTime(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  function resetAuthForm() {
    setEmail('');
    setPassword('');
    setAlert('');
  }

  function handleLogin() {
    const user = users.find((item) => item.email.toLowerCase() === email.toLowerCase() && item.password === password);
    if (!user) {
      setAlert('Email ou senha inválidos.');
      return;
    }
    setCurrentUser(user);
    setScreen('home');
    setAlert('');
  }

  function handleSignup() {
    if (!email || !password) {
      setAlert('Preencha email e senha.');
      return;
    }
    if (users.some((item) => item.email.toLowerCase() === email.toLowerCase())) {
      setAlert('Usuário já cadastrado.');
      return;
    }
    const newUser = { email, password };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    setScreen('home');
    setAlert('');
  }

  function handleLogout() {
    setCurrentUser(null);
    setScreen('auth');
    setCurrentUser(null);
    resetAuthForm();
  }

  function handleCreateCalendar() {
    const name = calendarForm.name.trim();
    const people = calendarForm.participants.map((value) => value.trim()).filter(Boolean).slice(0, 5);
    if (!name) {
      setAlert('Dê um nome ao calendário.');
      return;
    }
    if (people.length === 0) {
      setAlert('Adicione pelo menos uma pessoa.');
      return;
    }
    const newCalendar = {
      id: `${Date.now()}`,
      name,
      owner: currentUser.email,
      participants: people.map((person) => ({ name: person, workDays: [], start: '09:00', end: '17:00' })),
      events: [],
    };
    setCalendars((prev) => [...prev, newCalendar]);
    setSelectedCalendarId(newCalendar.id);
    setScreen('calendarDetail');
    setCalendarForm({ name: '', participants: defaultParticipants });
    setAlert('Calendário criado! Agora preencha as disponibilidades.');
  }

  function handleAvailabilitySave() {
    if (availabilityForm.start >= availabilityForm.end) {
      setAlert('O horário de saída deve ser maior que o de entrada.');
      return;
    }
    setCalendars((prev) =>
      prev.map((calendar) => {
        if (calendar.id !== selectedCalendarId) return calendar;
        const updatedParticipants = calendar.participants.map((person, index) => {
          if (index !== participantIndex) return person;
          return {
            ...person,
            workDays: availabilityForm.workDays,
            start: availabilityForm.start,
            end: availabilityForm.end,
          };
        });
        return { ...calendar, participants: updatedParticipants };
      })
    );
    setAlert('Disponibilidade salva.');
    if (participantIndex + 1 < (selectedCalendar?.participants.length ?? 0)) {
      setParticipantIndex(participantIndex + 1);
      const next = selectedCalendar.participants[participantIndex + 1];
      setAvailabilityForm({ workDays: next.workDays, start: next.start, end: next.end });
    } else {
      setScreen('calendarDetail');
      setParticipantIndex(0);
      setAvailabilityForm({ workDays: [], start: '09:00', end: '17:00' });
    }
  }

  function handleStartAvailability() {
    if (!selectedCalendar) return;
    setParticipantIndex(0);
    const first = selectedCalendar.participants[0] || { workDays: [], start: '09:00', end: '17:00' };
    setAvailabilityForm({ workDays: first.workDays, start: first.start, end: first.end });
    setScreen('availability');
    setAlert('Preencha a disponibilidade para cada pessoa do calendário.');
  }

  function handleAddEvent() {
    const title = eventForm.title.trim();
    if (!title) {
      setAlert('Informe um título para o evento.');
      return;
    }
    if (eventForm.start >= eventForm.end) {
      setAlert('Hora de término deve ser maior que início.');
      return;
    }
    setCalendars((prev) =>
      prev.map((calendar) => {
        if (calendar.id !== selectedCalendarId) return calendar;
        return {
          ...calendar,
          events: [...calendar.events, { ...eventForm, id: `${Date.now()}` }],
        };
      })
    );
    setEventForm({ title: '', day: 'Mon', start: '09:00', end: '10:00' });
    setAlert('Evento adicionado.');
  }

  function renderAuthScreen() {
    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <Text style={styles.title}>Calendário Compartilhado</Text>
        <View style={styles.switchRow}>
          <TouchableOpacity onPress={() => { setAuthMode('login'); setAlert(''); }} style={[styles.tabButton, authMode === 'login' && styles.tabButtonActive]}>
            <Text style={styles.tabText}>Login</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setAuthMode('signup'); setAlert(''); }} style={[styles.tabButton, authMode === 'signup' && styles.tabButtonActive]}>
            <Text style={styles.tabText}>Cadastro</Text>
          </TouchableOpacity>
        </View>
        <TextInput placeholder="Email" placeholderTextColor="#999" style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <TextInput placeholder="Senha" placeholderTextColor="#999" style={styles.input} secureTextEntry value={password} onChangeText={setPassword} />
        {!!alert && <Text style={styles.alert}>{alert}</Text>}
        <TouchableOpacity onPress={authMode === 'login' ? handleLogin : handleSignup} style={styles.button}>
          <Text style={styles.buttonText}>{authMode === 'login' ? 'Entrar' : 'Cadastrar'}</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    );
  }

  function renderHomeScreen() {
    const userCalendars = calendars.filter((calendar) => calendar.owner === currentUser.email || calendar.participants.some((person) => person.name.toLowerCase() === currentUser.email.toLowerCase()));
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Bem-vindo, {currentUser.email}</Text>
        <ScrollView style={styles.section}>
          <Text style={styles.sectionTitle}>Seus calendários</Text>
          {userCalendars.length === 0 ? (
            <Text style={styles.text}>Nenhum calendário cadastrado ainda.</Text>
          ) : (
            userCalendars.map((calendar) => (
              <TouchableOpacity key={calendar.id} style={styles.card} onPress={() => { setSelectedCalendarId(calendar.id); setScreen('calendarDetail'); setAlert(''); }}>
                <Text style={styles.cardTitle}>{calendar.name}</Text>
                <Text style={styles.cardSubtitle}>{calendar.participants.length} pessoa(s)</Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
        <View style={styles.footerButtons}>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => { setScreen('calendarForm'); setAlert(''); }}>
            <Text style={styles.secondaryButtonText}>Criar calendário</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={handleLogout}>
            <Text style={styles.secondaryButtonText}>Sair</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function renderCalendarForm() {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Novo Calendário</Text>
        <TextInput placeholder="Nome do calendário" placeholderTextColor="#999" style={styles.input} value={calendarForm.name} onChangeText={(text) => setCalendarForm((prev) => ({ ...prev, name: text }))} />
        <Text style={styles.sectionTitle}>Pessoas (máx 5)</Text>
        {calendarForm.participants.map((value, index) => (
          <TextInput
            key={index}
            placeholder={`Pessoa ${index + 1}`}
            placeholderTextColor="#999"
            style={styles.input}
            value={value}
            onChangeText={(text) => {
              const participants = [...calendarForm.participants];
              participants[index] = text;
              setCalendarForm((prev) => ({ ...prev, participants }));
            }}
          />
        ))}
        {!!alert && <Text style={styles.alert}>{alert}</Text>}
        <View style={styles.footerButtons}>
          <TouchableOpacity style={styles.button} onPress={handleCreateCalendar}>
            <Text style={styles.buttonText}>Criar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => setScreen('home')}>
            <Text style={styles.secondaryButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  function renderCalendarDetail() {
    if (!selectedCalendar) return renderHomeScreen();
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{selectedCalendar.name}</Text>
        <Text style={styles.sectionTitle}>Participantes</Text>
        {selectedCalendar.participants.map((person, index) => (
          <View style={styles.card} key={`${person.name}-${index}`}>
            <Text style={styles.cardTitle}>{person.name}</Text>
            <Text style={styles.text}>Dias trabalhados: {person.workDays.length ? person.workDays.join(', ') : 'não definido'}</Text>
            <Text style={styles.text}>Horário: {person.start} - {person.end}</Text>
          </View>
        ))}
        <Text style={styles.sectionTitle}>Datas livres em comum</Text>
        <Text style={styles.text}>{commonFreeDays.length ? commonFreeDays.join(', ') : 'Nenhuma data livre comum'}</Text>
        <Text style={styles.sectionTitle}>Horário em comum</Text>
        <Text style={styles.text}>{commonWorkingWindow ?? 'Preencha todas as disponibilidades'}</Text>
        <Text style={styles.sectionTitle}>Eventos</Text>
        {selectedCalendar.events.length === 0 ? (
          <Text style={styles.text}>Nenhum evento cadastrado.</Text>
        ) : (
          selectedCalendar.events.map((event) => (
            <View key={event.id} style={styles.eventCard}>
              <Text style={styles.cardTitle}>{event.title}</Text>
              <Text style={styles.text}>{event.day} • {event.start} - {event.end}</Text>
            </View>
          ))
        )}
        {!!alert && <Text style={styles.alert}>{alert}</Text>}
        <View style={styles.footerButtons}>
          <TouchableOpacity style={styles.button} onPress={handleStartAvailability}>
            <Text style={styles.buttonText}>Preencher Disponibilidade</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={() => setScreen('eventForm')}>
            <Text style={styles.buttonText}>Adicionar Evento</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => setScreen('home')}>
            <Text style={styles.secondaryButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  function renderAvailabilityScreen() {
    if (!selectedCalendar) return renderHomeScreen();
    const person = selectedCalendar.participants[participantIndex];
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Disponibilidade de {person?.name}</Text>
        <Text style={styles.sectionTitle}>Dias de trabalho</Text>
        <View style={styles.dayRow}>
          {daysOfWeek.map((day) => {
            const selected = availabilityForm.workDays.includes(day);
            return (
              <TouchableOpacity
                key={day}
                style={[styles.dayButton, selected && styles.dayButtonActive]}
                onPress={() => {
                  const workDays = availabilityForm.workDays.includes(day)
                    ? availabilityForm.workDays.filter((item) => item !== day)
                    : [...availabilityForm.workDays, day];
                  setAvailabilityForm((prev) => ({ ...prev, workDays }));
                }}
              >
                <Text style={[styles.dayButtonText, selected && styles.dayButtonTextActive]}>{day}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={styles.sectionTitle}>Horário de trabalho</Text>
        <TextInput placeholder="Início (HH:MM)" placeholderTextColor="#999" style={styles.input} value={availabilityForm.start} onChangeText={(text) => setAvailabilityForm((prev) => ({ ...prev, start: text }))} />
        <TextInput placeholder="Fim (HH:MM)" placeholderTextColor="#999" style={styles.input} value={availabilityForm.end} onChangeText={(text) => setAvailabilityForm((prev) => ({ ...prev, end: text }))} />
        <Text style={styles.text}>Pessoa {participantIndex + 1} de {selectedCalendar.participants.length}</Text>
        {!!alert && <Text style={styles.alert}>{alert}</Text>}
        <View style={styles.footerButtons}>
          <TouchableOpacity style={styles.button} onPress={handleAvailabilitySave}>
            <Text style={styles.buttonText}>Salvar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => setScreen('calendarDetail')}>
            <Text style={styles.secondaryButtonText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  function renderEventForm() {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Novo Evento</Text>
        <TextInput placeholder="Título" placeholderTextColor="#999" style={styles.input} value={eventForm.title} onChangeText={(text) => setEventForm((prev) => ({ ...prev, title: text }))} />
        <Text style={styles.sectionTitle}>Dia</Text>
        <View style={styles.dayRow}>
          {daysOfWeek.map((day) => (
            <TouchableOpacity
              key={day}
              style={[styles.dayButton, eventForm.day === day && styles.dayButtonActive]}
              onPress={() => setEventForm((prev) => ({ ...prev, day }))}
            >
              <Text style={[styles.dayButtonText, eventForm.day === day && styles.dayButtonTextActive]}>{day}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.sectionTitle}>Horário</Text>
        <TextInput placeholder="Início" placeholderTextColor="#999" style={styles.input} value={eventForm.start} onChangeText={(text) => setEventForm((prev) => ({ ...prev, start: text }))} />
        <TextInput placeholder="Fim" placeholderTextColor="#999" style={styles.input} value={eventForm.end} onChangeText={(text) => setEventForm((prev) => ({ ...prev, end: text }))} />
        {!!alert && <Text style={styles.alert}>{alert}</Text>}
        <View style={styles.footerButtons}>
          <TouchableOpacity style={styles.button} onPress={handleAddEvent}>
            <Text style={styles.buttonText}>Salvar evento</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => setScreen('calendarDetail')}>
            <Text style={styles.secondaryButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.root}>
      {screen === 'auth' && renderAuthScreen()}
      {screen === 'home' && renderHomeScreen()}
      {screen === 'calendarForm' && renderCalendarForm()}
      {screen === 'calendarDetail' && renderCalendarDetail()}
      {screen === 'availability' && renderAvailabilityScreen()}
      {screen === 'eventForm' && renderEventForm()}
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f6f7fb',
  },
  container: {
    flexGrow: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1b1f3b',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d9dbe3',
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    marginBottom: 12,
    color: '#20232a',
  },
  button: {
    width: '100%',
    backgroundColor: '#3d5afe',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  secondaryButton: {
    width: '100%',
    backgroundColor: '#eef2ff',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryButtonText: {
    color: '#3d5afe',
    fontWeight: '700',
    fontSize: 16,
  },
  section: {
    marginBottom: 18,
    width: '100%',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    color: '#1b1f3b',
  },
  card: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  eventCard: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: '#eef2ff',
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
    color: '#1b1f3b',
  },
  cardSubtitle: {
    color: '#55617a',
    fontSize: 14,
  },
  text: {
    color: '#4c5566',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 8,
  },
  alert: {
    color: '#cc2a2a',
    marginBottom: 8,
    fontWeight: '600',
  },
  footerButtons: {
    width: '100%',
  },
  tabButton: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#eef2ff',
    paddingVertical: 14,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  tabButtonActive: {
    backgroundColor: '#3d5afe',
  },
  tabText: {
    color: '#3d5afe',
    fontWeight: '700',
  },
  dayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  dayButton: {
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d9dbe3',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  dayButtonActive: {
    backgroundColor: '#3d5afe',
    borderColor: '#3d5afe',
  },
  dayButtonText: {
    color: '#1b1f3b',
    fontWeight: '700',
  },
  dayButtonTextActive: {
    color: '#fff',
  },
  switchRow: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 16,
  },
});
